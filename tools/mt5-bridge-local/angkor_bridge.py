"""Account-pinned, loopback-only MT5 reader for the private Angkor site."""
import datetime as dt
import decimal
import json
import secrets
import threading
import math
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit
from pathlib import Path

ORIGIN = 'https://angkor-trading-community.goldendrape1024.chatgpt.site'
# LOCAL TEST COPY (owner approved 2026-12-19): also accept the local reproduction on port 3000.
ORIGINS = frozenset({ORIGIN, 'http://localhost:3000', 'http://127.0.0.1:3000'})
IP, PORT = '127.0.0.1', 18741
ZONE = dt.timezone(dt.timedelta(hours=7))
SYMBOLS = frozenset('XAUUSD XAGUSD EURUSD GBPUSD USDJPY AUDUSD USDCAD USDCHF NZDUSD EURJPY GBPJPY BTCUSD ETHUSD'.split())
PERIODS = {'1m':'M1','5m':'M5','15m':'M15','30m':'M30','1h':'H1','4h':'H4','1D':'D1','1W':'W1'}
D = decimal.Decimal

def net_deals(mt, month, offset=0):
    """Posted trading cash flow in the original account unit and Cambodia day."""
    if not re.fullmatch('20[0-9]{2}-(0[1-9]|1[0-2])',month):
        raise ValueError('month')
    start = dt.datetime.fromisoformat(month+'-01').replace(tzinfo=ZONE)
    end = (start + dt.timedelta(days=32)).replace(day=1)
    begin,finish=int(start.timestamp())+offset,int(end.timestamp())+offset
    events = mt.history_deals_get(begin,finish)
    if events is None:
        raise RuntimeError('History unavailable')
    comm_types = {getattr(mt,'DEAL_TYPE_'+k,None) for k in ('COMMISSION','COMMISSION_DAILY','COMMISSION_MONTHLY','COMMISSION_AGENT_DAILY','COMMISSION_AGENT_MONTHLY')}
    valid = {mt.DEAL_TYPE_BUY,mt.DEAL_TYPE_SELL}|(comm_types-{None})
    rows,seen=[],set()
    for event in events:
        if not begin<=event.time<finish or event.type not in valid or event.ticket in seen:
            continue
        seen.add(event.ticket)
        when=dt.datetime.fromtimestamp(event.time-offset,ZONE)
        profit,commission,swap,fee=[D(str(getattr(event,k,0))) for k in ('profit','commission','swap','fee')]
        net=profit+commission+swap+fee
        if not net.is_finite():
            raise RuntimeError('Invalid amount')
        if event.type in comm_types:
            title='Commission'
        else:
            side='Buy' if event.type==mt.DEAL_TYPE_BUY else 'Sell'
            title=f'{event.symbol}  {side}  {event.volume:g}'
        rows.append({'id':str(len(rows)), 'title':title, 'date':when.date().isoformat(),
                     'amount':float(net), 'body':f'{when:%H:%M:%S} · P/L {profit} · Comm {commission} · Swap {swap} · Fee {fee}'})
    return rows

def map_symbols(mt,explicit):
    result={}
    info=mt.symbols_get()
    if info is None:
        raise RuntimeError('Open Market Watch and reconnect MT5')
    for s in SYMBOLS:
        names=[v.name for v in info if v.visible and v.name.upper().startswith(s)]
        if s in explicit:
            if explicit[s] in names:
                result[s]=explicit[s]
        elif s in names:
            result[s]=s
        elif len(names)==1:
            result[s]=names[0]
    return result

class Feed:
    def __init__(self,mt,config):
        self.mt=mt
        self.mapping=config.get('symbols',{})
        self.offset=round(float(config.get('timestamp_adjustment_hours',0))*3600)
        if abs(self.offset)>14*3600:
            raise ValueError('Invalid timestamp adjustment')
        account=self.account()
        self.pin=(account.server,account.login,account.currency)
        self.names=map_symbols(mt,self.mapping)
        self.lock=threading.Lock()
    def account(self):
        inf=self.mt.terminal_info()
        a=self.mt.account_info()
        if not inf or not inf.connected or not a or not a.login:
            raise RuntimeError('Open MT5 and sign into a connected account.')
        return a
    def check(self):
        a=self.account()
        if self.pin!=(a.server,a.login,a.currency):
            raise RuntimeError('Account changed. Restart the bridge.')
        return a
    def get_rates(self,s,tf,n):
        if s not in SYMBOLS or tf not in PERIODS or not 1<=n<=1600:
            raise ValueError('Unsupported request')
        broker=self.names.get(s)
        if not broker:
            raise LookupError('Symbol is not in Market Watch')
        info=self.mt.symbol_info(broker)
        rows=self.mt.copy_rates_from_pos(broker,getattr(self.mt,'TIMEFRAME_'+PERIODS[tf]),0,n)
        if info is None or rows is None or not len(rows):
            raise LookupError('No bars')
        return broker,int(info.digits),rows
    def dispatch(self,route,params):
        with self.lock:
            a=self.check()
            if route=='/status':
                result={'account':'MT5 ••'+str(a.login)[-3:],'currency':a.currency}
            elif route=='/deals':
                result={'deals':net_deals(self.mt,params.get('month',''),self.offset)}
            elif route=='/bars':
                broker,dec,rates=self.get_rates(params.get('symbol'),params.get('period'),int(params.get('count','100')))
                bars=[dict(time=int(v['time'])-self.offset,open=float(v['open']),high=float(v['high']),low=float(v['low']),
                           close=float(v['close']),volume=int(v['tick_volume'])) for v in rates]
                result={'bars':bars,'digits':dec,'symbol':broker}
            elif route=='/quotes':
                choices=set(params.get('symbols','').split(','))
                if choices-SYMBOLS:
                    raise ValueError('Unsupported watchlist')
                self.names=map_symbols(self.mt,self.mapping)
                result={}
                for s in sorted(choices):
                    try:
                        broker,dec,daily=self.get_rates(s,'1D',2)
                        bar=daily[-1]
                        q={'digits':dec,'price':float(bar['close']),'open':float(bar['open']),'brokerSymbol':broker,
                           'prev':float(daily[-2]['close']) if len(daily)>1 else 0,'high':float(bar['high']),'low':float(bar['low']),'history':[]}
                        result[s]=q
                        q['history']=[float(v['close']) for v in self.get_rates(s,'1h',64)[-1]]
                    except LookupError:
                        continue
            else:
                raise ValueError('Unknown route')
            self.check()
            return result

class Handler(BaseHTTPRequestHandler):
    timeout=8
    def log_message(self,*args):
        pass
    def permitted(self):
        return self.headers.get('Host')==f'{IP}:{self.server.server_port}' and self.headers.get('Origin') in ORIGINS
    def send(self,code,payload=None):
        raw=b'' if payload is None else json.dumps(payload,allow_nan=False,separators=(',',':')).encode()
        self.send_response(code)
        if self.permitted():
            self.send_header('Access-Control-Allow-Origin',self.headers.get('Origin'))
            self.send_header('Access-Control-Allow-Methods','GET, OPTIONS')
            self.send_header('Access-Control-Allow-Headers','Authorization')
            self.send_header('Access-Control-Allow-Private-Network','true')
            self.send_header('Access-Control-Max-Age','300')
        self.send_header('Vary','Origin')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Type','application/json')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Length',str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)
    def do_OPTIONS(self):
        self.send(204 if self.permitted() else 403)
    def do_GET(self):
        if not self.permitted():
            return self.send(403)
        if not secrets.compare_digest(self.headers.get('Authorization','').encode(),self.server.bearer):
            return self.send(401)
        if len(self.path)>1024:
            return self.send(400)
        try:
            p=urlsplit(self.path)
            params={k:v[0] for k,v in parse_qs(p.query,max_num_fields=4).items()}
            data=self.server.feed.dispatch(p.path,params)
            self.send(200,data)
        except (ValueError,TypeError):
            self.send(400)
        except LookupError:
            self.send(404)
        except (BrokenPipeError,ConnectionResetError):
            return
        except Exception:
            self.send(503)

def main():
    import MetaTrader5 as mt
    config=json.loads(Path(__file__).with_name('config.json').read_text(encoding='utf-8-sig'))
    path=config.get('terminal_path')
    if not (mt.initialize(path,timeout=15000) if path else mt.initialize(timeout=15000)):
        raise SystemExit('Cannot find MT5. Open the terminal or check terminal_path in config.json.')
    try:
        feed=Feed(mt,config)
        print('Read-only session. Verify account ending in',str(feed.pin[1])[-3:],feed.pin[2])
        print('Symbols:',', '.join(sorted(feed.names.values())) or 'Add symbols to Market Watch.')
        print('Destination:',', '.join(sorted(ORIGINS)),'(LOCAL TEST COPY)')
        print('Check the account first. Use the code only in the private site. Ctrl+C stops sharing.')
        token='ATC-'+secrets.token_urlsafe(24)
        with ThreadingHTTPServer((IP,PORT),Handler) as server:
            server.bearer=('Bearer '+token).encode()
            server.feed=feed
            print('Bridge code:',token,flush=True)
            server.serve_forever()
    except KeyboardInterrupt:
        print('Stopped.')
    finally:
        mt.shutdown()
if __name__=='__main__':
    main()


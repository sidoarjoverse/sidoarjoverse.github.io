import os,sys,json,pyarrow.dataset as ds,pyarrow.fs as fs,pyarrow.compute as pc,pyarrow.parquet as pq
from urllib.parse import urlparse
fs.initialize_s3  # noqa
u=urlparse(os.environ.get('HTTPS_PROXY','')); ca='/root/.ccr/ca-bundle.crt'
k=dict(anonymous=True,region='us-west-2',connect_timeout=20,request_timeout=60)
if u.hostname: k['proxy_options']={'scheme':u.scheme or 'http','host':u.hostname,'port':u.port,**({'username':u.username,'password':u.password} if u.username else {})}
S=fs.S3FileSystem(**k); th,ty=sys.argv[1].split('/'); X0,Y0,X1,Y1=112.7270,-7.2560,112.7490,-7.2350
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={th}/type={ty}/',filesystem=S,format='parquet')
b=lambda a:pc.field('bbox',a)
t=d.to_table(filter=(b('xmin')<X1)&(b('xmax')>X0)&(b('ymin')<Y1)&(b('ymax')>Y0)); pq.write_table(t,f'osm/{ty}.parquet'); print(ty,t.num_rows,t.column_names)

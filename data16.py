"""Rebuild the offline Mali sample with Python 3 and NumPy."""
import zipfile, csv, gzip, io, json, urllib.request, pathlib, sys
import numpy as np
sources={
 'grain16':'https://apps.fas.usda.gov/psdonline/downloads/psd_grains_pulses_csv.zip',
 'srtm16':'https://s3.amazonaws.com/elevation-tiles-prod/skadi/N12/N12W006.hgt.gz',
 'rainalt':'https://archive-api.open-meteo.com/v1/archive?latitude=12.38&longitude=-5.47&start_date=2009-01-01&end_date=2023-12-31&daily=precipitation_sum&models=era5',
 'yield16':'https://ourworldindata.org/grapher/sorghum-yield.csv'}
def fetch(name):
 if len(sys.argv)>1:return (pathlib.Path(sys.argv[1])/name).read_bytes()
 return urllib.request.urlopen(sources[name],timeout=90).read()
d=np.frombuffer(gzip.decompress(fetch('srtm16')),dtype='>i2').reshape(3601,3601)
# 160 by 160 arc seconds centered near 12.38N, 5.47W.
d=d[2152:2312,1828:1988]
assert d.min()>0
z=np.rint(d.reshape(80,2,80,2).mean(axis=(1,3))).astype(int)
r=json.loads(fetch('rainalt'))['daily']
rain=dict(zip(r['time'],r['precipitation_sum']))
yields={int(y):round(float(t)*1000,1) for _,code,y,t in list(csv.reader(io.StringIO(fetch('yield16').decode())))[1:] if code=='MLI'}
psd={}
with zipfile.ZipFile(io.BytesIO(fetch('grain16'))) as archive:
 for row in csv.DictReader(io.TextIOWrapper(archive.open('psd_grains_pulses.csv'),encoding='latin1')):
  if row['Country_Name']=='Mali' and row['Commodity_Description']=='Sorghum':
   psd[int(row['Market_Year']),row['Attribute_Description']]=int(float(row['Value'])*1000)
years=[]
for year in range(2009,2024):
 days=[v for k,v in rain.items() if str(year)+'-06-01'<=k<=str(year)+'-09-28']
 assert len(days)==120 and min(days)>=0 and yields[year]>0
 years.append(dict(year=year,daily=days,kg=yields[year],ha=psd[year,'Area Harvested'],tonnes=psd[year,'Production'],use=psd[year,'Domestic Consumption']))
pathlib.Path('mali.mjs').write_text('export const mali='+json.dumps(dict(sources=sources,z=z.tolist(),years=years),separators=(',',':'))+';\n')

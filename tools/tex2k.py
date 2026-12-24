# fetch 2K scans, pack normal.xy + roughness + AO in one map, encode KTX2 (UASTC, zstd) at 2048/1024/512
import json,subprocess,sys,os,io,time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
OUT,KTX=sys.argv[1],sys.argv[2]
L='asphalt_02 concrete_pavement_02 grass_ground coast_sand_01 grey_roof_01 brick_wall_10 red_brick_03 concrete_wall_008 white_stucco corrugated_iron_02 marble_01 dirty_carpet wood_floor rock_face_03 aerial_grass_rock clay_roof_tiles_02 concrete_floor_worn_001 brown_brick_02 dark_brick_wall painted_plaster_wall yellow_plaster blue_plaster_weathered cobblestone_pavement herringbone_pavement large_grey_tiles terrazzo_tiles rusty_metal_sheet leather_red_02 dark_planks gravel_ground_01 asphalt_04 concrete_wall_004'.split()
def get(u):
  for k in range(4):
    r=subprocess.run(['curl','-sSfL','--max-time','90',u],capture_output=True)
    if r.returncode==0: return r.stdout
    time.sleep(1+k)
  raise Exception('get '+u)
def one(n):
  if all(os.path.exists(f'{OUT}/{s}/{n}_{m}.ktx2') for s in (2048,1024,512) for m in 'dn'): return n+' cached'
  f=json.loads(get('https://api.polyhaven.com/files/'+n)); im=lambda k:Image.open(io.BytesIO(get(f[k]['2k']['jpg']['url'])))
  d=im('Diffuse').convert('RGB'); nr=im('nor_gl').convert('RGB').split()
  if 'arm' in f: a=im('arm').convert('RGB').split(); ao,ro=a[0],a[1]
  else: ro=im('Rough').convert('L'); ao=im('AO').convert('L') if 'AO' in f else Image.new('L',ro.size,255)
  p=Image.merge('RGBA',(nr[0],nr[1],ro.resize(nr[0].size),ao.resize(nr[0].size)))
  for s in (2048,1024,512):
    os.makedirs(f'{OUT}/{s}',exist_ok=True)
    for m,i in (('d',d),('n',p)):
      t=f'tmp_{n}_{m}_{s}.png'; i.resize((s,s),Image.LANCZOS).save(t,compress_level=1,icc_profile=None)
      subprocess.run([KTX,'create','--assign-tf','srgb' if m=='d' else 'linear','--assign-primaries','bt709','--format','R8G8B8_SRGB' if m=='d' else 'R8G8B8A8_UNORM','--generate-mipmap','--encode','uastc','--uastc-quality','1','--zstd','18','--threads','1',t,f'{OUT}/{s}/{n}_{m}.ktx2'],check=True,capture_output=True); os.remove(t)
  return n
with ThreadPoolExecutor(3) as ex:
  for r in [ex.submit(one,n) for n in L]:
    try: print(r.result(),flush=True)
    except Exception as e: print('ERR',repr(e)[:300],getattr(e,'stderr',b'')[-300:],flush=True)
print('DONE',flush=True)

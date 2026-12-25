"""Builds every map file. See MAP_DATA_METHODOLOGY.md.

  build_geo.py <datameet/maps clone> <india-constituency-maps clone> <work dir>

1. Census 2011 districts (DataMeet, CC BY 2.5 IN) are projected to one flat 1000-unit wide frame.
2. A table assigns each district to the state, province or territory it belonged to at each date on which
   the political map changed. State outlines for past years are dissolved from it in the browser, so they are
   approximations: tehsil-level transfers are not shown.
3. Constituency layers (before and after the 2008 delimitation, plus the 2022-23 orders) are put in the same frame.
mapshaper (npm) does the simplification.
"""
import json, os, subprocess, sys, warnings
import geopandas as gpd
from shapely.affinity import affine_transform
from shapely.ops import unary_union
warnings.filterwarnings('ignore')
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DM, IC, WORK = sys.argv[1:4]
STEP = sys.argv[4] if len(sys.argv) > 4 else 'all'
OUT = ROOT + '/public/geo'; os.makedirs(OUT + '/ac', exist_ok=True); os.makedirs(WORK, exist_ok=True)
CRS = '+proj=laea +lat_0=22.5 +lon_0=82.5 +datum=WGS84 +units=m'
MS = os.environ.get('MAPSHAPER', 'mapshaper')

D = gpd.read_file(DM + '/Districts/Census_2011/2011_Dist.shp').to_crs(CRS)
# The census file has one polygon for the whole area administered by Pakistan. India's own maps put its northern part
# (Gilgit-Baltistan) in Ladakh and the rest in Jammu and Kashmir, so it is split along the line in the district layer.
_pk = D.index[D.DISTRICT == 'Data Not Available'][0]
_az = gpd.read_file(DM + '/Country/disputed/pok-districts-alhasan.geojson').set_crs(4326, allow_override=True).to_crs(CRS)
_az = _az[_az.PROVINCE == 'AZAD KASHMIR'].geometry.make_valid().union_all().buffer(1500)
_whole = D.geometry[_pk].buffer(0)
D = gpd.GeoDataFrame(__import__('pandas').concat([D, D.loc[[_pk]]], ignore_index=True), crs=CRS)
_rest = sorted(gpd.GeoSeries([_whole.difference(_az)]).explode(index_parts=False), key=lambda g: -g.area)
D.loc[_pk, 'geometry'] = unary_union([_whole.intersection(_az), *_rest[1:]]).buffer(0); D.loc[len(D) - 1, 'geometry'] = _rest[0]
D.loc[_pk, 'DISTRICT'] = 'Pakistan-administered, west'; D.loc[len(D) - 1, 'DISTRICT'] = 'Pakistan-administered, north'
x0, y0, x1, y1 = D.total_bounds; K = 1000 / (x1 - x0)
flat = lambda g: affine_transform(g, [K, 0, 0, -K, -x0 * K, y1 * K])
HEIGHT = round((y1 - y0) * K)
def prep(g): g = g.to_crs(CRS); g['geometry'] = g.geometry.make_valid().map(flat); return g
def ms(src, dst, keep, q='', snap='0.02'):
    # coordinates are already planar; "none" CRS stops mapshaper from guessing degrees
    subprocess.run([*MS.split(), '-i', *src, 'combine-files', 'snap', 'snap-interval=' + snap, '-simplify', keep, 'keep-shapes', 'weighted', '-clean', 'rewind', '-o', dst, 'format=topojson', 'quantization=' + (q or '12000'), 'force'], check=True, capture_output=True)

CUR = {'Andaman & Nicobar Island': 'andaman-and-nicobar-islands', 'Arunanchal Pradesh': 'arunachal-pradesh', 'Dadara & Nagar Havelli': 'dadra-and-nagar-haveli-and-daman-and-diu', 'Daman & Diu': 'dadra-and-nagar-haveli-and-daman-and-diu', 'Jammu & Kashmir': 'jammu-and-kashmir', 'NCT of Delhi': 'delhi', 'Kerala': 'kerala'}
slug = lambda s: s.lower().replace(' & ', '-and-').replace(' ', '-')
NAMES = {'Lahul & Spiti': 'Lahaul and Spiti', 'Y.s.r.': 'Y.S.R. (Cuddapah)', 'Leh (ladakh)': 'Leh', 'Kaimur (bhabua)': 'Kaimur', 'Saran (chhapra)': 'Saran', 'Sant Ravi Das Nagar(bhadohi)': 'Sant Ravidas Nagar (Bhadohi)', 'Janjgir-champa': 'Janjgir-Champa', 'Saraikela-kharsawan': 'Seraikela-Kharsawan', 'Garhchiroli': 'Gadchiroli', 'Gondiya': 'Gondia', 'Buldana': 'Buldhana', 'Bid': 'Beed', 'Ahmadnagar': 'Ahmednagar', 'Ahmadabad': 'Ahmedabad', 'Mahesana': 'Mehsana', 'Dohad': 'Dahod', 'Banas Kantha': 'Banaskantha', 'Sabar Kantha': 'Sabarkantha', 'Baramula': 'Baramulla', 'Punch': 'Poonch', 'Shupiyan': 'Shopian', 'Badgam': 'Budgam', 'Kanniyakumari': 'Kanyakumari', 'Thoothukkudi': 'Thoothukudi', 'Nagappattinam': 'Nagapattinam', 'Darjiling': 'Darjeeling', 'Haora': 'Howrah', 'Hugli': 'Hooghly', 'Maldah': 'Malda', 'Koch Bihar': 'Cooch Behar', 'Puruliya': 'Purulia', 'Barddhaman': 'Bardhaman', 'Bara Banki': 'Barabanki', 'Kheri': 'Lakhimpur Kheri', 'Hardwar': 'Haridwar', 'Garhwal': 'Pauri Garhwal', 'Anugul': 'Angul', 'Baleshwar': 'Balasore', 'Bauda': 'Boudh', 'Debagarh': 'Deogarh', 'Kendujhar': 'Keonjhar', 'Chittaurgarh': 'Chittorgarh', 'Dhaulpur': 'Dholpur', 'Jalor': 'Jalore', 'Ganganagar': 'Sri Ganganagar', 'Chamrajnagar': 'Chamarajanagar', 'Chikkaballapura': 'Chikkaballapur', 'Pakistan-administered, west': 'Administered by Pakistan (Azad Kashmir)', 'Pakistan-administered, north': 'Administered by Pakistan (Gilgit-Baltistan)'}

T = 'Andhra Pradesh:Adilabad,Hyderabad,Karimnagar,Khammam,Mahbubnagar,Medak,Nalgonda,Nizamabad,Rangareddy,Warangal'
G = dict(
 telangana=T,
 marathwada='Maharashtra:Aurangabad,Jalna,Bid,Osmanabad,Latur,Parbhani,Hingoli,Nanded',
 vidarbha='Maharashtra:Buldana,Akola,Washim,Amravati,Yavatmal,Wardha,Nagpur,Bhandara,Gondiya,Chandrapur,Garhchiroli',
 ka_hyd='Karnataka:Bidar,Gulbarga,Yadgir,Raichur,Koppal', ka_bom='Karnataka:Belgaum,Bijapur,Bagalkot,Dharwad,Gadag,Haveri,Uttara Kannada', ka_mad='Karnataka:Dakshina Kannada,Udupi', bellary='Karnataka:Bellary', coorg='Karnataka:Kodagu',
 malabar='Kerala:Kasaragod,Kannur,Wayanad,Kozhikode,Malappuram,Palakkad', kanya='Tamil Nadu:Kanniyakumari',
 saurashtra='Gujarat:Rajkot,Jamnagar,Porbandar,Junagadh,Bhavnagar,Surendranagar', kutch='Gujarat:Kachchh',
 mb='Madhya Pradesh:Bhind,Morena,Sheopur,Gwalior,Shivpuri,Guna,Ashoknagar,Vidisha,Rajgarh,Shajapur,Ujjain,Dewas,Indore,Dhar,Jhabua,Alirajpur,Ratlam,Mandsaur,Neemuch,West Nimar,Barwani',
 vp='Madhya Pradesh:Datia,Tikamgarh,Chhatarpur,Panna,Satna,Rewa,Sidhi,Singrauli,Shahdol,Umaria,Anuppur', bhopal='Madhya Pradesh:Bhopal,Sehore,Raisen',
 pepsu='Punjab:Patiala,Sangrur,Barnala,Bathinda,Mansa,Fatehgarh Sahib,Kapurthala,Faridkot|Haryana:Jind,Mahendragarh|Himachal Pradesh:Solan',
 hp50='Himachal Pradesh:Chamba,Mandi,Sirmaur,Shimla,Kinnaur', bilaspur='Himachal Pradesh:Bilaspur', hp66='Himachal Pradesh:Kangra,Hamirpur,Una,Kullu,Lahul & Spiti,Solan',
 ajmer='Rajasthan:Ajmer', purulia='West Bengal:Puruliya', ladakh='Jammu & Kashmir:Leh (ladakh),Kargil,Pakistan-administered; north',
 # 1947: districts that were mostly princely territory, by group
 baroda='Gujarat:Mahesana,Patan,Vadodara,Amreli', gujstates='Gujarat:Banas Kantha,Sabar Kantha,Dohad,Narmada,The Dangs', deccan='Maharashtra:Kolhapur,Sangli',
 cistates='Madhya Pradesh:Datia,Tikamgarh,Chhatarpur,Panna,Satna,Rewa,Sidhi,Singrauli,Shahdol,Umaria,Anuppur,Bhopal,Sehore,Raisen,Bhind,Morena,Sheopur,Gwalior,Shivpuri,Guna,Ashoknagar,Vidisha,Rajgarh,Shajapur,Ujjain,Dewas,Indore,Dhar,Jhabua,Alirajpur,Ratlam,Mandsaur,Neemuch,West Nimar,Barwani',
 orstates='Odisha:Mayurbhanj,Kendujhar,Dhenkanal,Balangir,Subarnapur,Kalahandi,Sundargarh,Debagarh,Bauda,Nayagarh', cgstates='Chhattisgarh:Bastar,Dakshin Bastar Dantewada,Bijapur,Narayanpur,Uttar Bastar Kanker,Rajnandgaon,Kabeerdham,Raigarh,Jashpur,Surguja,Koriya', serai='Jharkhand:Saraikela-kharsawan',
 upstates='Uttar Pradesh:Rampur|Uttarakhand:Tehri Garhwal,Uttarkashi', cooch='West Bengal:Koch Bihar', khasi='Meghalaya:East Khasi Hills,West Khasi Hills,Ri Bhoi', pudu='Tamil Nadu:Pudukkottai')
key = lambda s, d: (s.strip(), d.strip())
IDX = {key(s, d): i for i, (s, d) in enumerate(zip(D.ST_NM, D.DISTRICT))}
def grp(g):
    out = []
    for part in G[g].split('|'):
        st, ds = part.split(':'); out += [IDX[(st, d.replace(';', ','))] for d in ds.split(',')]
    return out
def st(*names): return [i for i, s in enumerate(D.ST_NM) if s in names]

def eras():
    now = [CUR.get(s, slug(s)) for s in D.ST_NM]
    for i in grp('telangana'): now[i] = 'telangana'
    for i in grp('ladakh'): now[i] = 'ladakh'
    # walk backwards from the present: each step says what the listed districts belonged to BEFORE that date
    B = []
    def before(date, what, *moves): B.append((date, what, [(ids, u) for ids, u in moves]))
    dnh, dd = st('Dadara & Nagar Havelli'), st('Daman & Diu')
    before('2020-01-26', 'Dadra and Nagar Haveli and Daman and Diu merged into one Union Territory.', (dnh, 'dadra-and-nagar-haveli'), (dd, 'daman-and-diu'))
    before('2019-10-31', 'The state of Jammu and Kashmir was divided into the Union Territories of Jammu and Kashmir and Ladakh.', (grp('ladakh'), 'jammu-and-kashmir'))
    before('2014-06-02', 'Telangana was separated from Andhra Pradesh.', (grp('telangana'), 'andhra-pradesh'))
    before('2000-11-15', 'Jharkhand was separated from Bihar.', (st('Jharkhand'), 'bihar'))
    before('2000-11-09', 'Uttaranchal, now Uttarakhand, was separated from Uttar Pradesh.', (st('Uttarakhand'), 'uttar-pradesh'))
    before('2000-11-01', 'Chhattisgarh was separated from Madhya Pradesh.', (st('Chhattisgarh'), 'madhya-pradesh'))
    before('1987-05-30', 'Goa became a state. Daman and Diu stayed a Union Territory.', (st('Goa') + dd, 'goa-daman-and-diu'))
    before('1987-02-20', 'Mizoram and Arunachal Pradesh became states.')
    before('1975-05-16', 'Sikkim joined the Union as a state.', (st('Sikkim'), 'x-sikkim'))
    before('1972-01-21', 'Manipur, Tripura and Meghalaya became states. Mizoram and Arunachal Pradesh became Union Territories.', (st('Meghalaya', 'Mizoram'), 'assam'))
    before('1971-01-25', 'Himachal Pradesh became a state.')
    before('1966-11-01', 'Punjab was reorganised. Haryana and the Union Territory of Chandigarh were created and the hill districts went to Himachal Pradesh.', (st('Haryana', 'Chandigarh') + grp('hp66'), 'punjab'))
    before('1963-12-01', 'Nagaland became a state.', (st('Nagaland'), 'assam'))
    before('1961-12-20', 'Goa, Daman and Diu became a Union Territory after Portuguese rule ended.', (st('Goa') + dd, 'x-portugal'))
    before('1961-08-11', 'Dadra and Nagar Haveli became a Union Territory.', (dnh, 'x-portugal'))
    before('1960-05-01', 'Bombay State was divided into Maharashtra and Gujarat.', (st('Maharashtra', 'Gujarat'), 'bombay-state'))
    before('1956-11-01', 'The States Reorganisation Act came into force: fourteen states and six Union Territories.',
           (grp('telangana') + grp('marathwada') + grp('ka_hyd'), 'hyderabad-state'), (st('Andhra Pradesh') , 'andhra-state'), (grp('telangana'), 'hyderabad-state'),
           (grp('vidarbha'), 'madhya-pradesh'), (grp('saurashtra'), 'saurashtra'), (grp('kutch'), 'kutch'), (grp('ka_bom'), 'bombay-state'),
           (st('Kerala') + grp('kanya'), 'travancore-cochin'), (grp('malabar') + grp('ka_mad') + st('Lakshadweep'), 'madras-state'), ([i for i in st('Tamil Nadu') if i not in grp('kanya')], 'madras-state'),
           (grp('coorg'), 'coorg'), (grp('mb'), 'madhya-bharat'), (grp('vp'), 'vindhya-pradesh'), (grp('bhopal'), 'bhopal'), (grp('pepsu'), 'pepsu'), (grp('ajmer'), 'ajmer'), (grp('purulia'), 'bihar'),
           ([i for i in st('Karnataka') if i not in grp('ka_hyd') + grp('ka_bom') + grp('ka_mad') + grp('coorg')], 'mysore-state'))
    before('1954-11-01', 'France handed over Pondicherry, Karaikal, Mahe and Yanam.', (st('Puducherry'), 'x-france'))
    before('1954-07-01', 'Bilaspur was merged with Himachal Pradesh.', (grp('bilaspur'), 'bilaspur'))
    before('1953-10-01', 'Andhra State, the first state formed on the basis of language, was separated from Madras. Most of Bellary went to Mysore.', (st('Andhra Pradesh'), 'madras-state'), (grp('telangana'), 'hyderabad-state'), (grp('bellary'), 'madras-state'))
    before('1950-01-26', 'The Constitution came into force. Its First Schedule listed Part A, B, C and D states and territories.',
           (st('Karnataka'), 'x-mysore'), (grp('ka_bom'), 'bombay-state'), (grp('ka_mad') + grp('bellary'), 'madras-state'), (grp('coorg'), 'coorg'), (grp('telangana') + grp('marathwada') + grp('ka_hyd'), 'x-hyderabad'), (st('Rajasthan'), 'x-rajputana'), (grp('ajmer'), 'ajmer'),
           (grp('cistates'), 'x-central-india'), (grp('saurashtra'), 'x-kathiawar'), (grp('kutch'), 'x-kutch'), (grp('baroda'), 'x-baroda'), (grp('gujstates'), 'x-gujarat'), (grp('deccan'), 'x-deccan'),
           ([i for i in st('Kerala') + grp('kanya') if i not in grp('malabar')], 'x-travancore-cochin'), (grp('pepsu'), 'x-punjab-states'), (grp('hp50') + grp('bilaspur'), 'x-hill-states'), (st('Tripura'), 'x-tripura'), (st('Manipur'), 'x-manipur'),
           (grp('orstates') + grp('cgstates') + grp('serai'), 'x-eastern'), (grp('upstates'), 'x-up-states'), (grp('cooch'), 'x-cooch-behar'), (grp('khasi'), 'x-khasi'), (grp('pudu'), 'x-pudukkottai'), (st('Jammu & Kashmir'), 'x-kashmir'))
    cur = now[:]; out = []
    for date, what, moves in B:
        out.append(dict(date=date, what=what, units=cur[:]))
        for ids, u in moves:
            for i in ids: cur[i] = u
    out.append(dict(date='1947-08-15', what='India became independent. The provinces joined the new Dominion at once and the princely states joined over the next two years.', units=cur[:]))
    out.reverse()
    names = sorted({u for e in out for u in e['units']}); N = {n: i for i, n in enumerate(names)}
    # store the first table in full and only the changes after that
    res = []; prev = None
    for e in out:
        row = dict(date=e['date'], what=e['what'])
        if prev is None: row['all'] = [N[u] for u in e['units']]
        else:
            ch = {}
            for i, (a, b) in enumerate(zip(prev, e['units'])):
                if a != b: ch.setdefault(N[b], []).append(i)
            row['set'] = ch
        res.append(row); prev = e['units']
    # capitals, in map units
    import csv
    rows = list(csv.DictReader(open(ROOT + '/data/curated/capitals.tsv'), delimiter='\t'))
    pts = prep(gpd.GeoDataFrame(rows, geometry=gpd.points_from_xy([float(r['lon']) for r in rows], [float(r['lat']) for r in rows]), crs=4326))
    caps = [[r['unit'], r['place'], round(g.x, 1), round(g.y, 1), r['from'], r['to']] for r, g in zip(rows, pts.geometry)]
    json.dump(dict(width=1000, height=HEIGHT, frame=[round(x0, 1), round(y1, 1), K], units=names, eras=res, capitals=caps), open(OUT + '/eras.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    return now, out

now, E = eras()
print('eras', len(E), 'height', HEIGHT, 'units in 1950', len(set(E[1]['units'])))
# Who administers what in the north. The part held by Pakistan is one polygon of the census file. The part held by China is the
# Aksai Chin and Shaksgam areas of the dispute layer, and the corner of Leh that they cut off from the rest of the district.
flatd = D.geometry.make_valid().map(flat)
PAK = unary_union(list(flatd[D.DISTRICT.str.startswith('Pakistan-administered')])); LEH = flatd[D.DISTRICT.str.startswith('Leh')].iloc[0]
_ls = gpd.read_file(DM + '/Country/disputed/india-disputed-lsib.geojson').set_crs(4326, allow_override=True); _sh = gpd.read_file(DM + '/Country/disputed/shaksgam-ne.geojson').set_crs(4326, allow_override=True)
_c = prep(gpd.GeoDataFrame(geometry=[unary_union(list(_ls[_ls.COUNTRY_NA.str.startswith('Aksai')].geometry.make_valid()) + list(_sh.geometry.make_valid()))], crs=4326)).geometry.iloc[0]
_p = sorted(gpd.GeoSeries([LEH.difference(_c)]).explode(index_parts=False), key=lambda g: -g.area)
CHN = unary_union([_c.intersection(flatd.union_all()), *[g for g in _p[1:] if g.area > .5]]).buffer(0); PAK = PAK.difference(CHN)
HELD = unary_union([g for g, u in zip(flatd, now) if u in ('jammu-and-kashmir', 'ladakh')]).difference(unary_union([PAK, CHN]))
def held(g):
    """Constituency files draw the northern seats up to the claimed frontier; no vote is held beyond the two lines of control."""
    n = g.u.isin(['jammu-and-kashmir', 'ladakh']); g.loc[n, 'geometry'] = g.geometry[n].intersection(HELD).buffer(0); return g
def exchange(g, unit, a, b):
    """Two shapes that carry each other's name and number in the source file."""
    i, j = (g.index[(g.u == unit) & (g.k == k)][0] for k in (a, b))
    x, y = g.loc[i, ['k', 'n', 'r']].tolist(), g.loc[j, ['k', 'n', 'r']].tolist()
    g.loc[i, ['k', 'n', 'r']] = y; g.loc[j, ['k', 'n', 'r']] = x
if STEP in ('all', 'districts'):
    d = D.copy(); d['geometry'] = d.geometry.make_valid().map(flat)
    d['i'] = range(len(d)); d['n'] = [NAMES.get(x.strip(), x.strip()) for x in d.DISTRICT]; d['s'] = now
    d[['i', 'n', 's', 'geometry']].to_file(WORK + '/d.geojson', driver='GeoJSON')
    A = gpd.GeoDataFrame({'k': ['pakistan', 'china']}, geometry=[PAK, CHN])
    A.to_file(WORK + '/adm.geojson', driver='GeoJSON')
    ms([WORK + '/d.geojson'], OUT + '/districts.json', '6%', snap='0.005')
    ms([WORK + '/adm.geojson'], OUT + '/administered.json', '5%', q='4000')
UN = lambda s: {'Orissa': 'odisha', 'Pondicherry': 'puducherry', 'Uttaranchal': 'uttarakhand', 'Jammu & Kashmir': 'jammu-and-kashmir', 'Andaman & Nicobar Islands': 'andaman-and-nicobar-islands', 'Dadra & Nagar Haveli': 'dadra-and-nagar-haveli', 'Daman & Diu': 'daman-and-diu'}.get(s, slug(s))
if STEP in ('all', 'pc'):
    for era in ('pre2008', 'post2008'):
        p = prep(gpd.read_file(f'{IC}/{era}/parliamentary/india_parliamentary.shp'))
        p['u'] = p.ST_NAME.map(UN); p['k'] = p.PC_NO.astype(int); p['n'] = p.PC_NAME; p['r'] = p.PC_TYPE; p = held(p)
        if era == 'pre2008': exchange(p, 'madhya-pradesh', 18, 19)   # Bhopal and Hoshangabad
        p[['u', 'k', 'n', 'r', 'geometry']].to_file(f'{WORK}/{era}.geojson', driver='GeoJSON')
        ms([f'{WORK}/{era}.geojson'], f'{OUT}/pc-{era}.json', '5%' if era == 'post2008' else '6%', q='8000')
    p = p[~p.u.isin(['jammu-and-kashmir', 'assam'])][['u', 'k', 'n', 'r', 'geometry']]
    import pandas as pd
    R = []
    for f in ('U08_PC', 'U09_PC', 'S03_PC'):
        x = prep(gpd.read_file(f'{IC}/redelimited/parliamentary/{f}.shp')); x['u'] = x.ST_NAME.map(UN); x['k'] = x.PC_NO.astype(int); x['n'] = x.PC_NAME.str.replace(r' \(ex .*\)', '', regex=True); x['r'] = x.PC_TYPE; x = held(x); R.append(x[['u', 'k', 'n', 'r', 'geometry']])
    q = gpd.GeoDataFrame(pd.concat([p, *R]), geometry='geometry'); q.to_file(WORK + '/2024.geojson', driver='GeoJSON')
    ms([WORK + '/2024.geojson'], OUT + '/pc-2024.json', '5%', q='8000')
if STEP in ('all', 'ac'):
    from concurrent.futures import ThreadPoolExecutor
    jobs = []
    for era in ('pre2008', 'post2008'):
        a = prep(gpd.read_file(f'{IC}/{era}/assembly/india_assembly.shp')); a['u'] = a.ST_NAME.map(UN); a['k'] = a.AC_NO.astype(int); a['n'] = a.AC_NAME; a['r'] = a.AC_TYPE; a = held(a)
        # the order of 2008 numbered the seats of undivided Andhra Pradesh from the north-west: 1 to 119 became Telangana's in 2014
        if era == 'post2008': a.loc[(a.u == 'andhra-pradesh') & (a.k <= 119), 'u'] = 'telangana'
        # In Madhya Pradesh about one shape in six did not hold the town it is named after. DataMeet's own file does better, but lacks four seats of Indore.
        if era == 'post2008':
            m = gpd.read_file(DM + '/assembly-constituencies/India_AC.shp'); m = m[(m.ST_NAME == 'MADHYA PRADESH') & (m.AC_NO > 0)].dissolve(by='AC_NO', aggfunc='first').reset_index()
            m = prep(m); m['u'] = 'madhya-pradesh'; m['k'] = m.AC_NO.astype(int); m['n'] = m.AC_NAME.str.replace(r'\s*\((SC|ST)\)', '', regex=True); m['r'] = m.AC_NAME.str.extract(r'\((SC|ST)\)')[0]
            a = gpd.GeoDataFrame(__import__('pandas').concat([a[a.u != 'madhya-pradesh'], m[['u', 'k', 'n', 'r', 'geometry']]]), geometry='geometry')
        for u, x in a.groupby('u'):
            if (era, u) == ('pre2008', 'jammu-and-kashmir'): continue   # its names are on the wrong shapes throughout
            f = f'{WORK}/ac-{u}-{era}.geojson'; x[['k', 'n', 'r', 'geometry']].to_file(f, driver='GeoJSON'); jobs.append((f, f'{OUT}/ac/{u}-{era}.json'))
    x = prep(gpd.read_file(f'{IC}/redelimited/assembly/U08_AC.shp')); x['k'] = x.AC_NO.astype(int); x['n'] = x.AC_NAME; x['r'] = x.AC_TYPE; x['u'] = 'jammu-and-kashmir'; x = held(x)
    f = WORK + '/ac-jk22.geojson'; x[['k', 'n', 'r', 'geometry']].to_file(f, driver='GeoJSON'); jobs.append((f, OUT + '/ac/jammu-and-kashmir-2022.json'))
    with ThreadPoolExecutor(4) as ex: list(ex.map(lambda j: ms([j[0]], j[1], '12%', q='5000'), jobs))
    print('assembly layers', len(jobs))

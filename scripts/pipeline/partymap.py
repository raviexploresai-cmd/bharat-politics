"""Maps Election Commission party codes to this site's party ids.

ECI reuses codes, so a mapping can depend on year and state. Codes with no entry
become an automatic id ("x-<code>") with the name printed in the ECI report.
"""
import csv, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

SIMPLE = {
 'BJP':'bjp','BJS':'bjs','JS':'bjs','CPI':'cpi','CPM':'cpim','CPI(ML)(L)':'cpiml','AIFB':'aifb','FBL':'aifb','FBL(MG)':'fbm','FBM':'fbm','FBL(RG)':'fbr',
 'RSP':'rsp','SUC':'suci','SUCI':'suci','RCI':'rcpi','PWP':'pwp','PWPI':'pwp','MCOR':'mcc','MCO':'mcc','M-COR':'mcc',
 'KMPP':'kmpp','PSP':'psp','SOC':'socialist-lohia','SOP':'socialist-1971','SWA':'swatantra','GP':'gp','BKD':'bkd','BLD':'bld','JNP':'janata','JNP(JP)':'janata',
 'JNP(S)':'janata-secular','JNP(SC)':'janata-secular','LKD':'lok-dal','JD':'janata-dal','SJP(R)':'sjp-r','SAP':'samata','RJD':'rjd','BJD':'bjd','JD(S)':'jds','JD(U)':'jdu',
 'INLD':'inld','HLD(R)':'inld','JNJP':'jjp','RLD':'rld','LJP':'ljp','LJNSP':'ljp','LJPRV':'ljprv','BLSP':'rlsp','RSHTLKM':'rlm','HAMS':'hams','VSIP':'vip','LS':'lok-shakti','HVP':'hvp','HJCBL':'hjc',
 'VHP':'vhp-haryana','NCO':'nco','INC(U)':'inc-u','ICS':'ics','IC(S)':'ics','C(S)':'ics','ICS(SCS)':'ics-scs','ICJ':'icj','AIIC(T)':'aiict','BAC':'bangla-congress','UTC':'utkal-congress','JAC':'jana-congress',
 'LTC':'loktantrik-congress','ABLTC':'ablc','TMC(M)':'tmc-m','AITC':'aitc','NCP':'ncp','NCPSP':'ncpsp','YSRCP':'ysrcp','AINRC':'ainrc','AC':'arunachal-congress','MSCP':'mscp','KJP':'kjp','JVM':'jvm','BJSH':'bjsh',
 'HMS':'hms','ABHM':'hms','RRP':'rrp','SHS':'shs','SHSUBT':'shsubt','MNS':'mns','BVA':'bva','SCF':'scf','RPI':'rpi','REP':'rpi','RPK':'rpi-k','BSP':'bsp','BBM':'bbm','ASPKR':'aspkr','VCK':'vck',
 'DMK':'dmk','ADMK':'aiadmk','ADK(JL)':'aiadmk-jl','ADK(JR)':'aiadmk-jr','MDMK':'mdmk','DMDK':'dmdk','MADMK':'madmk','AMMKMNKZ':'ammk','TVK':'tvk','PMK':'pmk','TTP':'ttp','TNT':'ttp','CWP':'cwp','CWL':'cwp','JUSP':'jus','KLP':'klp','GKC':'gkc',
 'TTNC':'ttnc','TTCP':'ttnc','TTC':'ttnc','TDP':'tdp','TRS':'brs','BHRS':'brs','TPS':'tps','PRAP':'prp','AIMIM':'aimim','MIM':'aimim','IUML':'iuml','IML':'aiml-kerala','MLO':'aiml-kerala','AIUDF':'aiudf','UMFA':'umf',
 'KEC':'kec','KC':'kec','KEC(M)':'kecm','KCM':'kecm','KEC(J)':'kecj','KCJ':'kecj','KEC(B)':'kecb','JPSS':'jpss','SAD':'sad','ADS':'sad-sant','ADM':'sad-master','SAD(M)':'sad-mann','AAP':'aap','AAAP':'aap','JKN':'jkn','NC':'jkn','JKPDP':'jkpdp',
 'JKNPP':'jknpp','JPC':'jkpc','JMI':'jmi','JMM':'jmm','JHP':'jharkhand-party','AJSUP':'ajsu','CNSPJP':'cnspjp','CNPSPJP':'cnspjp','AGP':'agp','BOPF':'bopf','UPPL':'uppl','ASDC':'asdc','ADC':'asdc','PTC':'ptca','RJRD':'raijor',
 'AHL':'aphlc','HLC':'aphlc','HPD':'hspdp','HPSD':'hspdp','HPDP':'hspdp','HSPDP':'hspdp','HPU':'hpu','UDP':'udp','NPEP':'npp','VOTPP':'votpp','KHNAM':'khnam','NNO':'nno','NND':'nnd','NPC':'npc-nagaland','NPF':'npf','NDPP':'ndpp',
 'MNF':'mnf','PPC':'mpc','PC':'mpc','MZPC':'mpc','ZPM':'zpm','ZNP':'znp','MU':'mu','MPP':'mpp','MRP':'mpp','FPM':'fpm','MHU':'mhu','KNA':'kna','KPA':'kpa','PPA':'ppa','TUS':'tujs','TUJS':'tujs','INPT':'inpt','IPFT':'ipft','TMP':'tmp',
 'SDF':'sdf','SKM':'skm','SCR':'sikkim-congress-r','SPC':'sikkim-prajatantra','MAG':'mgp','UGS':'ugp','UGDP':'ugdp','GFP':'gfp','RVLTGONP':'rgp','GNLF':'gnlf','GOJAM':'gojam','IGL':'aigl','GL':'aigl','WBSP':'wbsp','AISF':'isf','RSSCMJP':'isf','WPI':'wpi',
 'ADAL':'apna-dal-s','SBSP':'sbsp','NINSHAD':'nishad','UKKD':'ukd','UKD':'ukd','UKDP':'ukd','HVC':'hlc-himachal','RLTP':'rltp','BHRTADVSIP':'bap','BTP':'btp','GGP':'ggp','JCCJ':'jccj','PHJSP':'prahar','JSS':'jan-surajya','RSPS':'rspaksha','SWP':'swabhimani',
 'ZP':'zamindar','AKAP':'akali-pepsu','LCP':'lcp','SHD':'shoshit-dal','CON':'inc','CONG':'inc','AIIC(S)':'aiict','IND':'ind','NPP':'npc-nagaland','PDF':'pdf-hyderabad','UDF':'udf-nagaland','MFB':'fbm',
}
def eci(code, year, state=''):
    y=int(year); s=state
    if code=='INC': return 'inc-u' if (y in(1978,1979) and s in('Andhra Pradesh','Karnataka','Maharashtra','Assam','Mizoram')) else 'inc'
    if code=='INC(I)': return 'inc'
    if code=='SP': return 'sp' if y>=1992 else ('socialist' if y<1955 else 'socialist-1971')
    if code=='SSP': return 'ssp-sikkim' if s=='Sikkim' or y>=1980 else 'ssp'
    if code=='LSS': return 'lss'
    if code=='LKSS': return 'lss'
    if code=='JP': return 'janata' if y>=1977 else 'jana-aikya' if s=='Bihar' else 'x-jp62'
    if code=='AD': return 'apna-dal' if s=='Uttar Pradesh' else ('sad' if s=='Punjab' else 'x-ad')
    if code=='PDP': return 'jkpdp' if 'Jammu' in s else 'x-pdp'
    if code=='PDF':
        if 'Meghalaya' in s: return 'pdf-meghalaya'
        if 'Jammu' in s: return 'x-jkpdf'
        return 'pdf-hyderabad'
    if code=='UDF': return 'udf-nagaland' if s=='Nagaland' else 'x-udf'
    if code=='JKD': return 'janata-kranti-dal' if y<1972 and s=='Bihar' else 'x-jharkhand-dal'
    if code=='JAP': return 'jana-aikya' if s=='Bihar' and y<1975 else 'x-jap'
    if code=='JKP': return 'x-jkp-jk' if 'Jammu' in s else 'jharkhand-party'
    if code=='KCP': return 'kecp' if s=='Kerala' else 'x-karnataka-congress'
    if code=='SJP': return 'sikkim-janata-parishad' if s=='Sikkim' else 'sjp-r'
    if code=='JSP': return 'jana-sena' if s=='Andhra Pradesh' or s=='Telangana' else 'x-jsp'
    if code=='NPP': return 'npc-nagaland' if s=='Nagaland' and y<2000 else 'npp' if y>=2013 else 'x-npp-'+re.sub('[^a-z]','',s.lower())
    if code=='CPI(ML)': return 'cpiml' if y>=2000 else 'x-cpiml'
    if code in('RPI(A)','RPPRINAT'): return 'rpi-a'
    if code=='DM': return 'x-dm'
    if code=='IND' or code=='Independent': return 'ind'
    if code in('KEC(M)',) and s and s!='Kerala': return 'x-kecm'
    if code in SIMPLE: return SIMPLE[code]
    return 'x-'+re.sub(r'[^a-z0-9]+','-',code.lower()).strip('-')

def registry():
    out={}
    for l in open(os.path.join(ROOT,'data','curated-parties.tsv'),encoding='utf8'):
        f=l.rstrip('\n').split('\t')
        if len(f)<7: continue
        out[f[0]]=dict(id=f[0],abbr=f[1],name=f[2],color=f[3],founded=f[4] or None,ended=f[5] or None,family=f[6])
    return out

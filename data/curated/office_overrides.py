"""Hand-checked input for scripts/pipeline/build_offices.py: page/table map, aliases, corrections."""
CM_PAGES = [
 ("Chief Minister of Andhra Pradesh", {0: 'andhra-state', 1: 'andhra-pradesh'}), ("Chief Minister of Arunachal Pradesh", {0: 'arunachal-pradesh', 1: 'arunachal-pradesh'}),
 ("Chief Minister of Assam", {0: 'assam', 1: 'assam'}), ("Chief Minister of Bihar", {1: 'bihar'}), ("Chief Minister of Chhattisgarh", {0: 'chhattisgarh'}),
 ("Chief Minister of Goa", {0: 'goa-daman-and-diu', 1: 'goa'}), ("Chief Minister of Gujarat", {0: 'saurashtra', 1: 'saurashtra', 2: 'gujarat'}), ("Chief Minister of Haryana", {0: 'haryana'}),
 ("Chief Minister of Himachal Pradesh", {1: 'himachal-pradesh', 2: 'himachal-pradesh'}), ("Chief Minister of Jharkhand", {0: 'jharkhand'}),
 ("Chief Minister of Karnataka", {0: 'mysore-state', 1: 'mysore-state', 2: 'karnataka'}), ("Chief Minister of Kerala", {2: 'travancore-cochin', 3: 'travancore-cochin', 4: 'kerala'}),
 ("Chief Minister of Madhya Pradesh", {1: 'vindhya-pradesh', 2: 'madhya-bharat', 3: 'madhya-bharat', 4: 'bhopal', 5: 'madhya-pradesh'}), ("Chief Minister of Maharashtra", {1: 'bombay-state', 3: 'maharashtra'}),
 ("Chief Minister of Manipur", {0: 'manipur', 1: 'manipur'}), ("Chief Minister of Meghalaya", {0: 'meghalaya', 1: 'meghalaya'}), ("Chief Minister of Mizoram", {0: 'mizoram', 1: 'mizoram'}),
 ("Chief Minister of Nagaland", {0: 'nagaland'}), ("Chief Minister of Odisha", {0: 'odisha', 1: 'odisha'}), ("Chief Minister of Punjab, India", {1: 'pepsu', 2: 'punjab'}),
 ("Chief Minister of Rajasthan", {1: 'rajasthan', 2: 'ajmer', 3: 'rajasthan'}), ("Chief Minister of Sikkim", {0: 'sikkim'}), ("Chief Minister of Tamil Nadu", {1: 'tamil-nadu', 3: 'tamil-nadu', 5: 'tamil-nadu'}),
 ("Chief Minister of Telangana", {0: 'telangana'}), ("Chief Minister of Tripura", {0: 'tripura', 1: 'tripura'}), ("Chief Minister of Uttar Pradesh", {0: 'uttar-pradesh', 1: 'uttar-pradesh'}),
 ("Chief Minister of Uttarakhand", {0: 'uttarakhand'}), ("Chief Minister of West Bengal", {0: 'west-bengal', 1: 'west-bengal'}), ("Chief Minister of Delhi", {0: 'delhi'}),
 ("Chief Minister of Jammu and Kashmir", {1: 'jammu-and-kashmir', 2: 'jammu-and-kashmir'}), ("Chief Minister of Puducherry", {1: 'puducherry'}), ("Chief Minister of Hyderabad State", {0: 'hyderabad-state'}),
]
CTX = {'andhra-state': 'Andhra', 'bombay-state': 'Bombay', 'travancore-cochin': 'Travancore', 'mysore-state': 'Mysore', 'hyderabad-state': 'Hyderabad', 'goa-daman-and-diu': 'Goa', 'pepsu': 'Patiala', 'saurashtra': 'Saurashtra'}
G = 'Governor'; L = 'Lieutenant Governor'; A = 'Administrator'; C = 'Chief Commissioner'
def one(u, i=0, t=G): return {i: (u, t)}
GOV_PAGES = [
 ("List of governors of Andhra Pradesh", {0: ('andhra-state', G), 1: ('andhra-pradesh', G)}), ("List of governors of Arunachal Pradesh", {0: ('arunachal-pradesh', C), 1: ('arunachal-pradesh', L), 2: ('arunachal-pradesh', G)}),
 ("List of governors of Assam", one('assam')), ("List of governors of Bihar", one('bihar', 1)), ("List of governors of Chhattisgarh", one('chhattisgarh')), ("List of governors of Goa", {0: ('goa-daman-and-diu', L), 1: ('goa', G)}),
 ("List of governors of Gujarat", one('gujarat', 1)), ("List of governors of Haryana", one('haryana', 1)), ("List of governors of Himachal Pradesh", {0: ('himachal-pradesh', L), 1: ('himachal-pradesh', G)}), ("List of governors of Jharkhand", one('jharkhand')),
 ("List of governors of Karnataka", {0: ('karnataka', G), 1: ('karnataka', G)}), ("List of governors of Kerala", one('kerala')), ("List of governors of Madhya Pradesh", one('madhya-pradesh')), ("List of governors of Maharashtra", {0: ('bombay-state', G), 1: ('maharashtra', G)}),
 ("List of governors of Manipur", one('manipur')), ("List of governors of Meghalaya", one('meghalaya')), ("List of governors of Mizoram", {0: ('mizoram', L), 1: ('mizoram', G)}), ("List of governors of Nagaland", one('nagaland')), ("List of governors of Odisha", one('odisha')),
 ("List of governors of Punjab, India", one('punjab')), ("List of governors of Rajasthan", {0: ('rajasthan', 'Rajpramukh'), 2: ('rajasthan', G)}), ("List of governors of Sikkim", one('sikkim')), ("List of governors of Tamil Nadu", {0: ('tamil-nadu', G), 1: ('tamil-nadu', G), 2: ('tamil-nadu', G)}),
 ("List of governors of Telangana", one('telangana')), ("List of governors of Tripura", one('tripura')), ("List of governors of Uttar Pradesh", one('uttar-pradesh')), ("List of governors of Uttarakhand", one('uttarakhand')), ("List of governors of West Bengal", one('west-bengal')),
]
NATIONAL = [
 ('prime-minister', 'List of prime ministers of India', [0], ('India', 'Prime Minister')), ('president', 'List of presidents of India', [1], ('India', 'President')), ('vice-president', 'List of vice presidents of India', [0], ('India', 'Vice President')),
 ('deputy-prime-minister', 'Deputy Prime Minister of India', [0], ('India',)), ('home', 'Minister of Home Affairs (India)', [0], ('India',)), ('finance', 'Minister of Finance (India)', [0], ('India',)),
 ('external-affairs', 'Minister of External Affairs (India)', [0], ('India',)), ('defence', 'Minister of Defence (India)', [0], ('India',)), ('speaker', 'Speaker of the Lok Sabha', [1], ('India', 'Speaker')),
 ('deputy-speaker', 'Deputy Speaker of the Lok Sabha', [0], ('India',)), ('lop-lok-sabha', 'Leader of the Opposition in Lok Sabha', [0], ('India',)), ('lop-rajya-sabha', 'Leader of the Opposition in Rajya Sabha', [0], ('India',)),
 ('deputy-chairman-rajya-sabha', 'Deputy Chairman of the Rajya Sabha', [0], ('India',)), ('cec', 'Chief Election Commissioner of India', [0], ('India', 'Election Commissioner')), ('chief-justice', 'List of chief justices of India', [2], ('Chief Justice', 'India')),
 ('attorney-general', 'Attorney General of India', [1], ('India', 'Attorney')), ('governor-general', 'List of governors-general of India', [2], ('Governor-General',)),
]
PARTY = {
 'indian national congress (r)': 'inc', 'indian national congress (requisitionists)': 'inc', 'indian national congress (indira)': 'inc', 'indian national congress (i)': 'inc', 'indian national congress (o)': 'nco', 'indian national congress (organisation)': 'nco',
 'indian national congress (u)': 'inc-u', 'indian national congress (urs)': 'inc-u', 'telugu desam party': 'tdp', "people's party of arunachal": 'ppa', 'jana kranti dal': 'janata-kranti-dal', 'samyukta socialist party': 'ssp', 'bharat rashtra samithi': 'brs', 'telangana rashtra samithi': 'brs',
 'communist party of india (marxist)': 'cpim', 'independent': 'ind', 'ind': 'ind', 'akali dal – sant fateh singh group': 'sad-sant', 'punjab janata party': 'punjab-janata', 'sikkim national congress': 'snc', 'manipur united front': 'muf-manipur', 'progressive democratic front': 'pdf-goa',
 'goa rajiv congress party': 'x-grcp', "goa people's congress": 'gpcp', 'rashtriya janata party': 'x-airjp', 'samajwadi janata party (rashtriya)': 'sjp-r', 'samyukta vidhayak dal': 'svd', 'indian congress (socialist)': 'ics', 'all india n.r. congress': 'ainrc',
 'jammu & kashmir national conference': 'jkn', 'jammu and kashmir national conference': 'jkn', 'national conference': 'jkn', 'jammu and kashmir peoples democratic party': 'jkpdp', "jammu & kashmir people's democratic party": 'jkpdp', "people's democratic party": 'jkpdp', "jammu and kashmir people's democratic party": 'jkpdp',
 'awami national conference': 'x-anc', 'all india trinamool congress': 'aitc', 'trinamool congress': 'aitc', 'nagaland nationalist organisation': 'nno', 'united democratic front-progressive': 'udf-nagaland', 'nationalist democratic progressive party': 'ndpp', 'tamilaga vettri kazhagam': 'tvk',
 'congress for democracy': 'cfd', "mizoram people's conference": 'mpc', 'janata party (secular)': 'janata-secular', 'janata party (s)': 'janata-secular', 'none': 'ind', 'nonpartisan': 'ind', 'non-partisan': 'ind',
}
PERSON = {
 'Nandamuri Taraka Rama Rao': 'N. T. Rama Rao', 'Nedurumalli Janardhana Reddy': 'N. Janardhana Reddy', 'Abdul Ghafoor': ('Abdul Ghafoor', 'Abdul Ghafoor (politician, born 1918)'), 'Rasiklal Parikh': 'Rasiklal Umedchand Parikh', 'P. Govinda Menon': 'Panampilly Govinda Menon',
 'P. A. Thanu Pillai': 'Pattom A. Thanu Pillai', 'Sambhu Nath Shukla': ('Shambhu Nath Shukla', ''), 'Gopikrishna Vijayavargiya': ('Gopikrishna Vijayvargiya', ''), 'Takhatmal Jain': ('Takhatmal Jain', ''), 'Longjam Thambou Singh': 'Longjam Thambou Singh', 'J. Dringwell Rymbai': 'J. D. Rymbai',
 'Brigadier Ṭhenphunga Sailo AVSM': 'T. Sailo', 'Darbara Singh': 'Darbara Singh', 'Amarinder Singh': 'Amarinder Singh', 'Gokul Lal Asawa': ('Gokul Lal Asawa', ''), 'Heera Lal Shastri': 'Hiralal Shastri', 'Bhim Bahadur Gurung': 'B. B. Gurung', 'Sanchaman Limboo': ('Sanchaman Limboo', ''),
 'Choudhari Charan Singh': 'Charan Singh', 'Narayan Datt Tiwari': 'N. D. Tiwari', 'Akhilesh Yadav': 'Akhilesh Yadav', 'Buddhadeb Bhattacharya': 'Buddhadeb Bhattacharjee', 'Khwaja Shamsuddin': 'Khwaja Shams-ud-Din', 'Mullath Kadingi Vellodi': 'M. K. Vellodi', 'Vijay': ('C. Joseph Vijay', 'Vijay (actor)'),
 'Longjam Thambou Singh MLA for Keishamthong': 'Longjam Thambou Singh',
}
FIX = {}
ADD = []

PERSON.update({
 # Two people of one name: the second value of the key is the State of the list being read.
 ('Hukam Singh', 'Haryana'): ('Hukam Singh', 'Hukam Singh (Haryana politician)'), ('Darbara Singh', 'Rajasthan'): ('Darbara Singh', 'Darbara Singh (speaker)'),
 # Officials whose nearest match by name is somebody else; they have no article of their own.
 'Justice Mehar Singh': ('Mehar Singh', ''), 'Arun Mathur': ('Arun Mathur', ''), 'Narendra Kumar, IAS': ('Narendra Kumar', ''), 'Markandey Singh, IPS': ('Markandey Singh', ''), 'Mata Prasad': ('Mata Prasad', ''),
 'Justice K. D. Sharma': ('K. D. Sharma', ''), 'Justice P. K. Banerjee': ('P. K. Banerjee', ''), ('Bhanu Pratap Singh', 'Karnataka'): ('Bhanu Pratap Singh', ''),
 'Babubhai Patel': 'Babubhai J. Patel', 'Babubhai J. Patel': 'Babubhai J. Patel', 'Babubhai Jashbhai Patel': 'Babubhai J. Patel',
 'Justice Anshuman Singh': 'Anshuman Singh (politician)', 'Justice Saiyid Fazl Ali': 'Fazl Ali', 'Justice Mandagadde Rama Jois': 'Rama Jois', 'Justice Om Prakash Verma': 'O. P. Verma',
'Narayan Dutt Tiwari': 'N. D. Tiwari', 'K. A. A. Raja': ('K. A. A. Raja', ''), 'R. N. Haldipur': ('R. N. Haldipur', ''), 'Thanjavelu Rajeshwar': 'T. V. Rajeswar', 'Kateekal Sankaranarayanan': 'K. Sankaranarayanan', 'Justice Brij Mohan Lal': ('Brij Mohan Lal', ''),
 'Tumkur Sivasankar': ('Tumkur Sivasankar', ''), 'K. R. Damle': ('K. R. Damle', ''), 'Nakul Sen': ('Nakul Sen', ''), 'S. K. Banerji': ('S. K. Banerji', ''), 'P. S. Gill': ('P. S. Gill', ''), 'Bharat Vir Wanchoo IPS': 'B. V. Wanchoo', 'Ram Krishna Trivedi ICS': 'R. K. Trivedi', 'Om Parkash': ('Om Prakash', ''),
 'Lt. Gen. K. Bhadur Singh': ('K. Bahadur Singh', ''), 'S. Chakravarti ICS': ('S. Chakravarti', ''), 'Amin ud-din Ahmad Khan': 'Amin ud-din Ahmad Khan', 'Justice Guru Prasanna Singh': 'G. P. Singh', 'Justice Hashmatrai Khubchand Chainani': 'H. K. Chainani', 'Sadiq Ali': ('Sadiq Ali', 'Sadiq Ali (freedom fighter)'),
 'Justice S. K. Desai': ('S. K. Desai', ''), 'A. A. Rahim': 'A. A. Rahim', 'Ravindra Narayana Ravi IPS': 'R. N. Ravi', 'S. K. Chibber': ('S. K. Chibber', ''), 'N. P. Mathur': ('N. P. Mathur', ''), 'S. N. Kohli': 'Sourendra Nath Kohli', 'General Vijay Kumar Singh': 'V. K. Singh', 'Yashwant Narayan Sukthankar CIE ICS': ('Y. N. Sukthankar', ''),
 'Basappa Danappa Jatti': 'B. D. Jatti', 'Dadappa Chintappa Pavate': 'D. C. Pavate', 'Arjun Singh': ('Arjun Singh', 'Arjun Singh (Congress politician)'), 'Lieutenant General B. K. N. Chhibber': 'B. K. N. Chhibber', 'Shri Maharana Sir Bhupal Singh Bahadur KCIE': 'Bhupal Singh',
 'Brigadier His Highness Shri Maharajadhiraj Maharaja Mahim Mahendra Maharao Raja Sir Bhim Singh II Bahadur KCSI': ('Bhim Singh II of Kota', ''), 'Major General Maharaja Sawai Sir Man Singh II GCSI GCIE': 'Man Singh II', 'Justice Jagat Narain': ('Jagat Narain', ''), 'Raghukul Tilak': ('Raghukul Tilak', ''),
 'Jaya Chamaraja Wadiyar': 'Jayachamarajendra Wadiyar', 'Prabhudas B. Patwari': 'Prabhudas Patwari', 'S. L. Khurana': 'Sundar Lal Khurana', 'K. Rosaiah': 'Konijeti Rosaiah', 'Hormasji Pherozeshah Mody': 'Homi Mody', 'Justice Shashi Kanta Verma Chief Justice, Allahabad High Court': ('Shashi Kanta Verma', ''),
 'Justice Satish Chandra': ('Satish Chandra (judge)', ''), 'Prakash Chandra Sethi': 'Prakash Chandra Sethi', 'Chandra Shekhar': 'Chandra Shekhar', 'Jaswant Singh': 'Jaswant Singh', 'Dinesh Singh': ('Dinesh Singh', 'Dinesh Singh (politician, born 1925)'), 'Hukam Singh': ('Hukam Singh', 'Hukam Singh (Punjab politician)'),
 'G. G. Swell': 'George Gilbert Swell', 'Bhaurao Dewaji Khobragade': 'B. D. Khobragade', 'Harivansh': ('Harivansh', 'Harivansh Narayan Singh'), 'Nagendra Singh': 'Nagendra Singh', 'J. M. Lyngdoh': ('J. M. Lyngdoh', 'James Michael Lyngdoh'), 'Pralhad Balacharya Gajendragadkar': 'P. B. Gajendragadkar', 'Sarv Mittra Sikri': ('S. M. Sikri', ''),
 'Raghunandan Swarup Pathak': ('R. S. Pathak', ''), 'Engalaguppe Seetharamiah Venkataramiah': 'E. S. Venkataramiah', 'Sanjeevalu Rajendra Babu': 'S. Rajendra Babu', 'Handyala Lakshminarayanaswamy Dattu': 'H. L. Dattu', 'Nuthalapati Venkata Ramana': 'N. V. Ramana', 'Bhushan Ramkrishna Gavai': 'B. R. Gavai',
 'Motilal Chimanlal Setalvad': 'M. C. Setalvad', 'Chander Kishan Daphtary': 'C. K. Daphtary', 'S. V. Gupte': ('S. V. Gupte', ''), 'G. Ramaswamy': ('G. Ramaswamy', ''), 'Kotayan Katankot Venugopal': 'K. K. Venugopal', 'Louis Mountbatten, 1st Viscount Mountbatten of Burma': 'Lord Mountbatten',
})
PARTY.update({'janata dal (united front)': 'janata-dal', 'bharatiya janata party (national democratic alliance)': 'bjp', 'indian national congress (united progressive alliance)': 'inc', 'tamil maanila congress': 'tmc-m', 'nominated': ''})
SADR = 'Sadar-i-Riyasat'
GOV_PAGES += [
 ("List of governors of Jammu and Kashmir", {1: ('jammu-and-kashmir', SADR), 2: ('jammu-and-kashmir', G), 3: ('jammu-and-kashmir', L)}), ("List of lieutenant governors of Delhi", {1: ('delhi', L)}),
 ("List of lieutenant governors of Puducherry", {3: ('puducherry', L)}), ("List of lieutenant governors of Ladakh", {0: ('ladakh', L)}), ("List of administrators of Chandigarh", {0: ('chandigarh', C), 1: ('chandigarh', A)}),
 ("List of administrators of Dadra and Nagar Haveli and Daman and Diu", {0: ('dadra-and-nagar-haveli', A), 2: ('daman-and-diu', A), 3: ('dadra-and-nagar-haveli-and-daman-and-diu', A)}),
]
def gov(unit, title, rows):
    out = []
    for r in rows.strip().splitlines():
        n, a, b, *more = [x.strip() for x in r.split('|')]   # a fourth field, "acting", marks additional charge
        out.append(dict(office='governor', unit=unit, title=title, name=n, start=a, end=b or None, ctx=(unit.replace('-', ' ').title(), 'governor'), **({'acting': True} if more else {})))
    return out
# Lists read from the live Wikipedia articles on 24 Dec 2026 (not in the May 2026 snapshot as parseable tables)
ADD += gov('andaman-and-nicobar-islands', L, '''
Manohar Lal Kampani|1982-11-12|1985-12-03
Tirath Singh Oberoi|1985-12-04|1989-12
Romesh Bhandari|1989-12|1990-02-24
Ranjit Singh Dyal|1990-02-25|1990-12
Surjit Singh Barnala|1990-12|1993-03-18
Vakkom Purushothaman|1993-03-19|1996-03-18
Ishwari Prasad Gupta|1996-12-23|2001-05-25
Nagendra Nath Jha|2001-05-26|2004-01-04
Ram Kapse|2004-01-05|2006-05-30
Madan Mohan Lakhera|2006-02-12|2006-12-29|acting
Bhopinder Singh|2006-12-29|2013-06-30
Ajay Kumar Singh|2013-07-08|2016-08-17
Jagdish Mukhi|2016-08-22|2017-10-07
Devendra Kumar Joshi|2017-10-08|2026-09-14
Dinesh Sharma|2026-09-15|
''') + gov('lakshadweep', A, '''
U. R. Panicker|1956-11-01|1956-11-07
S. Mony|1956-11-08|1958-09-21
C. K. Balakrishna Nair|1958-09-22|1961-12-05
M. Ramunni|1961-12-06|1965-04-08
C. H. Naire|1965-04-09|1969-10-31
K. D. Menon|1969-11-01|1973-04-30
W. Shaiza|1973-05-22|1975-06-21
M. C. Verma|1975-06-22|1977-02-14
S. D. Lakhar|1977-02-21|1978-07-30
P. M. Nair|1978-07-31|1981-06-15
Pradip Mehra|1981-06-15|1982-07-21
Omesh Saigal|1982-07-21|1985-07-09
J. Sagar|1985-07-09|1987-09-08
Wajahat Habibullah|1987-09-08|1990-01-31
Pradip Singh|1990-02-01|1990-05-01
S. P. Aggarwal|1990-05-02|1992-05-03
Satish Chandra (administrator)|1992-05-04|1994-09-09
G. S. Chima|1994-09-09|1996-06-14
Rajeev Talwar|1996-08-01|1999-06-01
R. K. Verma|1999-06-01|1999-08-20
Chaman Lal|1999-08-21|2001-04-30
R. K. Verma|2001-04-30|2001-06-19
K. S. Mehra|2001-06-19|2004-06-20
S. P. Singh|2004-06-21|2004-11-21
Parimal Rai|2004-11-22|2006-08-11
Rajendra Kumar|2006-08-11|2006-12-21
B. V. Selvaraj|2006-12-22|2009-05-16
Satya Gopal|2009-05-27|2009-07-12
J. K. Dadoo|2009-07-13|2011-06-15
Amar Nath|2011-07-11|2012-07-12
H. Rajesh Prasad|2012-11-07|2015-10-22
Vijay Kumar (administrator)|2015-10-25|2016-09-06
Farooq Khan|2016-09-06|2019-07-18
Mihir Vardhan|2019-07-19|2019-11-02
Dineshwar Sharma|2019-11-03|2020-12-04
Praful Khoda Patel|2020-12-05|
''')
for n in ('U. R. Panicker', 'S. Mony', 'C. K. Balakrishna Nair', 'M. Ramunni', 'C. H. Naire', 'K. D. Menon', 'W. Shaiza', 'M. C. Verma', 'S. D. Lakhar', 'P. M. Nair', 'Pradip Mehra', 'Omesh Saigal', 'J. Sagar', 'Pradip Singh', 'S. P. Aggarwal', 'Satish Chandra (administrator)', 'G. S. Chima', 'Rajeev Talwar', 'R. K. Verma', 'Chaman Lal', 'K. S. Mehra', 'S. P. Singh', 'Parimal Rai', 'Rajendra Kumar', 'B. V. Selvaraj', 'Satya Gopal', 'J. K. Dadoo', 'Amar Nath', 'H. Rajesh Prasad', 'Vijay Kumar (administrator)', 'Mihir Vardhan', 'Tirath Singh Oberoi', 'Ishwari Prasad Gupta', 'Manohar Lal Kampani'):
    PERSON.setdefault(n, (n, ''))
PERSON.update({'Farooq Khan': ('Farooq Khan', ''), 'Dinesh Sharma': ('Dinesh Sharma', 'Dinesh Sharma (politician)'), 'Ajay Kumar Singh': ('A. K. Singh', '')})

# Changes after the snapshot date (13 May 2026), each checked against the live article and a news report on 24 Dec 2026
CM = 'chief-minister'; GV = 'governor'
# Hukam Singh was still an Akali Dal member of the opposition when he was first chosen as Deputy Speaker
FIX[('deputy-speaker', None, 'hukam-singh', '1956-03-20')] = {'party': ['sad']}

FIX.update({
 (CM, 'karnataka', 'siddaramaiah', '2023-05-20'): dict(end='2026-06-03'), (CM, 'kerala', 'pinarayi-vijayan', '2016-05-25'): dict(end='2026-05-18'),
 (GV, 'karnataka', 'thawar-chand-gehlot', '2021-07-11'): dict(end='2026-10-16'), (GV, 'kerala', 'rajendra-arlekar', '2025-01-02'): dict(end='2026-10-23'),
})
ADD += [
 dict(office=CM, unit='karnataka', name='D. K. Shivakumar', start='2026-06-03', end=None, party=['inc'], asm=[2023], con=['Kanakapura']), dict(office=CM, unit='kerala', name='V. D. Satheesan', start='2026-05-18', end=None, party=['inc'], asm=[2026], con=['Paravur']),
 dict(office=CM, unit='coorg', name='C. M. Poonacha', start='1952-03-27', end='1956-10-31', party=['inc'], asm=[1952]),
 dict(office=GV, unit='karnataka', title=G, name='Sudha Yadav', start='2026-10-16', end=None), dict(office=GV, unit='kerala', title=G, name='Om Prakash Mathur', start='2026-10-23', end=None), dict(office=GV, unit='odisha', title=G, name='Braj Mohan Ram', start='2026-10-18', end=None),
 dict(office=GV, unit='sikkim', title=G, name='Dushyant Kumar Gautam', start='2026-10-19', end=None), dict(office=GV, unit='uttarakhand', title=G, name='Dhal Singh Bisen', start='2026-10-19', end=None),
]
PERSON.update({
 'M.C. Pimputkar, ICS': ('M. C. Pimputkar', ''), 'Baleshwar Prasad, IAS': ('Baleshwar Prasad', ''), 'Krishan Chand, ICS': ('Krishan Chand', ''), 'Dalip Rai Kohli, ICS': ('D. R. Kohli', ''), 'P. G. Gavai, IAS': ('P. G. Gavai', ''), 'Prasannabhai Karunashankar Dave, IAS': ('P. K. Dave', ''), 'Vijai Kapoor, IAS': ('Vijai Kapoor', ''),
 'R.N. Haldipur': ('R. N. Haldipur', ''), 'S.L. Khurana': 'Sundar Lal Khurana', 'Tribhuvan Prasad Tewary': ('Tribhuvan Prasad Tewary', ''), 'Har Swarup Singh': ('Har Swarup Singh', ''), 'P.S. Rama Mohan Rao': 'P. S. Ramamohan Rao', 'Nagendra Nath Jha': ('Nagendra Nath Jha', ''), 'Brigadier': ('B. D. Mishra', 'B. D. Mishra'),
 'B. K. N. Chhibber': 'B. K. N. Chhibber', 'Atmaram "Appasaheb" Narsinh Karmalkar': ('Appasaheb Karmalkar', ''), 'Pratap Singh Gill': ('P. S. Gill', ''), 'S. K. Bandhopadhyay': ('S. K. Banerji', ''), 'Ramesh Chandra': ('Ramesh Chandra (administrator)', ''),
})
for n in ('Damodar Das', 'B. P. Bagchi', 'G. P. Gupta', 'J. C. Agrawal', 'B. S. Sarao', 'R. V. Mudras', 'Jayantibhai Desai', 'Antoni Furtado', 'Kishinchand Gobindram Badlani', 'K. S. Baidwan', 'Sanat Kaul', 'O. P. Kelkar', 'B. S. Bhalla', 'Ashish Kundra', 'Madhup Vyas'):
    PERSON.setdefault(n, (n, ''))
PERSON.update({
 'K. Kamaraj': 'K. Kamaraj', 'S. P. Mukherjee': ('S. P. Mukherjee (administrator)', ''), 'P. Govindan Nair': ('P. Govindan Nair', ''), 'Justice D. P. Gupta': ('D. P. Gupta', ''), 'Mohan Prakash Mathur': ('Mohan Prakash Mathur', ''), 'Madhavsinh Solanki': 'Madhav Singh Solanki', 'Chhedilal': ('Chhedi Lal', ''),
 'H. S. Dubey': ('H. S. Dubey', ''), 'P. S. Rao': ('P. S. Rao', ''), 'Krishna Banerjee': ('Krishna Banerjee', ''), 'Kashinath Raghunath Damle': ('K. R. Damle', ''), 'Ramesh Negi': ('Ramesh Negi', ''), 'Vikram Dev Dutt': ('Vikram Dev Dutt', ''),
 'Maj. Gen. K. S. Himmatsinhji Jadeja': ('K. S. Himmatsinhji', 'Himmatsinhji (general)'), 'Krishna Kumarsinhji Bhavsinhji': 'Krishna Kumarsinhji Bhavsinhji', 'Aziz Mushabber Ahmadi': 'Aziz Mushabber Ahmadi', 'Lal Narayan Sinha': 'Lal Narayan Sinha',
})
PERSON.update({'Kunwar Mahmud Ali Khan': ('Mahmud Ali Khan', ''), 'Bhopinder Singh': ('Bhopinder Singh', ''), 'Madan Mohan Lakhera': 'Madan Mohan Lakhera'})
FIX.update({
 (GV, 'odisha', 'kambhampati-hari-babu', '2025-01-03'): dict(end='2026-10-18'), (GV, 'sikkim', 'om-prakash-mathur', '2024-07-31'): dict(end='2026-10-19'), (GV, 'uttarakhand', 'gurmit-singh', '2021-09-09'): dict(end='2026-10-19'),
})
PERSON.update({'Mohan M.K. Wali, IAS': ('M. M. K. Wali', '')})
FIX.update({(GV, 'karnataka', 'v-s-ramadevi', '1999-12-02'): dict(end='2002-08-20')})
FIX.update({(GV, 'himachal-pradesh', 'surendra-nath', '1993-01-30'): dict(end='1993-02-10')})
ADD += [dict(office=GV, unit='himachal-pradesh', title=G, name='Surendra Nath', start='1993-11-27', end='1994-07-09', acting=True)]
# The list of external affairs ministers repeats his next post, defence, as a row of its own.
FIX.update({('external-affairs', None, 'shankarrao-chavan', '1984-07-19'): None})
# Three Chief Ministers' tables run on to the day the Assembly was dissolved; central rule had begun earlier.
# Pondicherry: orders of 12 January and 4 March 1991, listed among the papers laid before the Lok Sabha on 9 August 1991.
FIX.update({
 (CM, 'west-bengal', 'ajoy-mukherjee', '1969-02-25'): dict(end='1970-03-19'), (CM, 'punjab', 'surjit-singh-barnala', '1985-09-29'): dict(end='1987-05-11'),
 (CM, 'puducherry', 'm-d-r-ramachandran', '1990-03-08'): dict(end='1991-01-12'),
})
# Raghbir Singh died in office on 7 January 1955; the list runs his term on to the day his successor was sworn in.
FIX[('chief-minister', 'pepsu', 'raghbir-singh', '1954-03-08')] = {'end': '1955-01-07'}
# The list marks P. C. Sen's whole term as acting; only its first week was (2-8 July 1962), before the party elected him.
FIX[('chief-minister', 'west-bengal', 'prafulla-chandra-sen', '1962-07-02')] = {'acting': None}
# Vice Presidents and a Chief Justice who discharged the functions of the President.
for _p, _d in (('v-v-giri', '1969-05-03'), ('mohammad-hidayatullah', '1969-07-20'), ('b-d-jatti', '1977-02-11')): FIX[('president', None, _p, _d)] = {'acting': True}
# The list of heads of government gives Mahajan three days, to 30 October 1947, when Sheikh Abdullah took charge of an emergency administration. Mahajan stayed Prime Minister until 5 March 1948.
FIX[('chief-minister', 'jammu-and-kashmir', 'mehr-chand-mahajan', '1947-10-27')] = {'end': '1948-03-05'}
FIX[('chief-minister', 'jammu-and-kashmir', 'sheikh-abdullah', '1947-10-30')] = {'start': '1948-03-05'}
# Governors of 1947-50 whom the lists of Uttar Pradesh and Bombay State leave out, because they start in 1950 or in 1948.
# From "List of governors of the United Provinces" and "List of governors of the Bombay Presidency", read in the snapshot of May 2026.
_UP, _BY = ['w:List of governors of the United Provinces'], ['w:List of governors of the Bombay Presidency']
ADD += [
 dict(office=GV, unit='uttar-pradesh', title=G, name='Sarojini Naidu', start='1947-08-15', end='1949-03-02', exit='Died in office.', cites=_UP),
 dict(office=GV, unit='uttar-pradesh', title=G, name='Bidhu Bhushan Malik', start='1949-03-03', end='1949-05-01', acting=True, cites=_UP),
 dict(office=GV, unit='bombay-state', title=G, name='John Colville', start='1947-08-15', end='1948-01-05', cites=_BY),
]
PERSON.update({'Bidhu Bhushan Malik': ('Bidhu Bhushan Malik', ''), 'John Colville': ('John Colville', '')})
FIX[(GV, 'uttar-pradesh', 'homi-mody', '1950-01-26')] = dict(start='1949-05-02')

"""Choices behind the lists of Union ministers: which tables are read, who is meant by a name, and corrected dates.

Every correction gives its reason. The dates were compared with the articles on each Prime Minister's ministry (check_ministers.py).
"""
# ministry, article, tables of its cabinet-level heads
SELECT = [
    ('railways', 'Ministry of Railways (India)', [1]),
    ('agriculture', "Minister of Agriculture and Farmers' Welfare", [0]),
    ('commerce', 'Ministry of Commerce and Industry (India)', [0, 2]),
    ('industry', 'Ministry of Commerce and Industry (India)', [1]),
    ('education', 'Minister of Education (India)', [0]),
    ('law', 'Minister of Law and Justice', [0]),
    ('health', 'Ministry of Health and Family Welfare', [0]),
    ('labour', 'Ministry of Labour and Employment (India)', [0]),
    ('information', 'Ministry of Information and Broadcasting (India)', [0]),
    ('petroleum', 'Ministry of Petroleum and Natural Gas', [0]),
    ('communications', 'Minister of Communications (India)', [0]),
    ('steel', 'Ministry of Steel', [0]),
    ('parliamentary-affairs', 'Ministry of Parliamentary Affairs (India)', [0]),
    ('civil-aviation', 'Ministry of Civil Aviation (India)', [0]),
    ('power', 'Ministry of Power (India)', [0]),
    ('coal', 'Ministry of Coal', [0]),
    ('mines', 'Ministry of Mines (India)', [0]),
    ('transport', 'Minister of Road Transport and Highways', [0]),
    ('housing', 'Minister of Housing and Urban Affairs', [0]),
    ('rural-development', 'Ministry of Rural Development (India)', [0]),
    ('water', 'Ministry of Jal Shakti', [0, 2]),
    ('food', 'Ministry of Consumer Affairs, Food and Public Distribution', [0, 1, 2, 3, 4, 5]),
    ('environment', 'Ministry of Environment, Forest and Climate Change', [0]),
    ('textiles', 'Ministry of Textiles', [0]),
    ('social-justice', 'Ministry of Social Justice and Empowerment', [0]),
    ('planning', 'Ministry of Planning (India)', [0]),
    ('tourism', 'Ministry of Tourism (India)', [0]),
    ('chemicals', 'Ministry of Chemicals and Fertilizers', [0]),
    ('heavy-industries', 'Ministry of Heavy Industries', [0]),
    ('tribal-affairs', 'Ministry of Tribal Affairs', [0]),
    ('women-children', 'Ministry of Women and Child Development', [0]),
    ('shipping', 'Ministry of Ports, Shipping and Waterways', [0]),
    ('culture', 'Ministry of Culture (India)', [1]),
    ('youth-sports', 'Ministry of Youth Affairs and Sports', [0]),
    ('science', 'Ministry of Science and Technology (India)', [0]),
]
# name in a table -> article. A dash: the copy of Wikipedia used here has no article on this person.
NAME = {
    'Ajit Singh': 'Ajit Singh (politician, born 1939)', 'Arun Nehru': 'Arun Nehru', 'Humayun Kabir': 'Humayun Kabir (Indian National Congress politician)', 'Ashwani Kumar': 'Ashwani Kumar (politician)',
    'Santosh Kumar Gangwar': 'Santosh Gangwar', 'Captain Satish Sharma': 'Satish Sharma', 'Sher Singh Kadyan': '-', 'Zulfiquarullah MP for Sultanpur': 'Zulfiquarulla',
    'Bir Bahadur Singh': 'Vir Bahadur Singh', 'A. Raja': 'A. Raja', 'Chaudhary Birender Singh': 'Birender Singh (politician, born 1946)', 'Harinath Mishra MP for Darbhanga': '-',
    'Jitendra Singh': 'Jitendra Singh Rana', 'Dr. Jitendra Singh': 'Jitendra Singh Rana', 'Fazlur Rahman MP for Bettiah': '-', 'T. G. Venkatraman': 'G. Venkatraman', 'Sripati Chandrasekhar': 'Sripati Chandrasekhar',
    'K. Gopal MP for Karur': 'K. Gopal (INC politician)',
}
# The same name in one ministry only: (ministry, name in the table[, start]) -> article
NAME_IN = {('rural-development', 'Birender Singh', '2014-11-09'): 'Birender Singh (politician, born 1946)', ('youth-sports', 'Jitendra Singh', '2012-10-28'): 'Bhanwar Jitendra Singh'}
# article -> id, where the plain name is taken or the site already has the person under another name
ID = {'Birender Singh (politician, born 1946)': 'chaudhary-birender-singh', 'Jitendra Singh Rana': 'jitendra-singh'}
# (ministry, id, start in the table) -> corrected (start, end), with the reason
FIX = {
    # 21 September 1963 is the date in the article on the fourth Nehru ministry, and other posts changed hands that day.
    ('railways', 'swaran-singh', '1962-04-10'): ('1962-04-10', '1963-09-21'), ('railways', 'h-c-dasappa', '1963-09-01'): ('1963-09-21', '1964-06-09'),
    # The end was printed a year late: the next minister, N. D. Tiwari, came on 19 October 1980.
    ('labour', 'indira-gandhi', '1980-06-08'): ('1980-06-08', '1980-10-19'),
    # Sangma's earlier post ended, and T. Anjaiah left labour, on 20 January 1986; the table has September.
    ('labour', 'p-a-sangma', '1986-09-20'): ('1986-01-20', '1987-07-25'),
    # Both dates are in the article on the Rao ministry; the table has 1996.
    ('mines', 'balram-singh-yadav', '1991-06-21'): ('1991-06-21', '1995-09-15'), ('mines', 'giridhar-gamang', '1996-09-15'): ('1995-09-15', '1996-05-16'),
    # The table ends the term before it begins; the ministry lasted until 30 May 2019.
    ('power', 'r-k-singh', '2017-09-03'): ('2017-09-03', '2019-05-30'),
    # P. M. Sayeed held the post until his death on 18 December 2005.
    ('power', 'manmohan-singh', '2005-11-18'): ('2005-12-18', '2006-01-29'),
    # The first Vajpayee government took office on 16 May 1996.
    ('tourism', 'v-dhananjay-kumar', '1996-05-01'): ('1996-05-16', '1996-06-01'),
    # The Chandra Shekhar government ended on 21 June 1991.
    ('food', 'birender-singh', '1990-11-21'): ('1990-11-21', '1991-06-21'),
    # The change came with the reshuffle of 14 February 1983, as in the article on the ministry of the time.
    ('information', 'n-k-p-salve', '1982-09-02'): ('1982-09-02', '1983-02-14'), ('information', 'h-k-l-bhagat', '1983-01-14'): ('1983-02-14', '1984-10-31'),
    # The table has April 1964 for a term that ran until Nehru's death.
    ('transport', 'raj-bahadur', '1962-04-10'): ('1962-04-10', '1964-05-27'),
    # The next minister was sworn in on 25 June 1988.
    ('law', 'bindeshwari-dubey', '1988-02-14'): ('1988-02-14', '1988-06-25'),
    # Portfolios of the third Modi government were given out on 10 June 2024.
    ('communications', 'jyotiraditya-scindia', '2024-06-09'): ('2024-06-10', None), ('housing', 'manohar-lal-khattar', '2024-06-09'): ('2024-06-10', None),
    # He resigned on 25 July 2026, after the date of the copy of Wikipedia used here.
    ('education', 'dharmendra-pradhan', '2021-07-07'): ('2021-07-07', '2026-07-25'),
    # He died on 3 July 1982; the table lets the term run until the next minister came.
    ('water', 'kedar-pandey', '1982-01-15'): ('1982-01-15', '1982-07-03'),
}
# Terms that the tables do not have yet: ministry, id, article, start, end, party, rank, sources
ADD = [('education', 'pralhad-joshi', 'Pralhad Joshi', '2026-07-25', None, 'bjp', 'cabinet', ['communique-joshi-2026'])]
CITE = {('education', 'dharmendra-pradhan', '2021-07-07'): ['communique-joshi-2026']}
# (ministry, name in the table): the headings of a double column, and the tourism ministers listed under civil aviation
DROP = {('civil-aviation', 'Minister in the Department of Civil Aviation'), ('civil-aviation', 'Minister in the Department of Tourism'), ('civil-aviation', 'Srikant Kumar Jena')}
# Tables of ministries that existed side by side: (ministry, table) -> what it covers
PART = {('food', 3): 'Food', ('food', 4): 'Civil supplies'}
PART_UNTIL = '1996-05-16'
# Party names that office_overrides.py does not have, and terms with no party in the table
PARTY = {'Tamizhaga Rajiv Congress': 'x-trc', 'Hindu Mahasabha': 'hms'}
# T. A. Pai joined the Congress (Urs) in 1979 and stood for it in 1980.
PARTY_OF = {('railways', 't-a-pai', '1979-07-28'): 'inc-u', ('industry', 't-a-pai', '1979-11-27'): 'inc-u', ('parliamentary-affairs', 'kotha-raghuramaiah', '1973-02-05'): 'inc'}

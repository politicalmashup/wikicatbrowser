"""
PROCESS XML FILE TO EXTRACT RELEVANT INFO

Usage: called by parse_folder.py

"""

import bs4
import lxml
import json

def process_speeches(xml_file):
    """
    Processes individual xml files to extract relevant information of speeches

    :param xml_file: path to xml file
    :return: list of dictionaries containing relevant information of speeches in xml file
    """

    xml_doc = open(xml_file, 'r')
    xml_string = xml_doc.read()

    # added 'from_encoding' in below:
    soup = bs4.BeautifulSoup(xml_string, 'xml',from_encoding="utf-8")

    # get document ID, date & title
    doc_id = soup.identifier.string.lstrip().rstrip()
    date = soup.date.string.lstrip().rstrip()
    title = soup.title.string.lstrip().rstrip()

    speeches = soup.find_all('speech')
    dict_list = []

    i = 1
    for s in speeches:
        speech_dict = {}
        id = str(s['pm:id'])
        speech_dict['speech_id'] = id
        #speaker_function = s['pm:function']
        speaker = s['pm:speaker']
        #speaker = speaker_function + ' ' + speaker_name

        paragraphs = s.find_all('p')
        speech_clean = ''

        # concatenate paragraphs
        for p in paragraphs:
            p_clean = p.string

            # NOW SKIPS IF CANNOT BE HANDLED AS STRING,
            # CHECK FOR BETTER SOLUTION WITH UNICODE/UTF-8 ETC
            if isinstance(p_clean, basestring):
                speech_clean += p_clean + '\n'

        links = s.find_all('link')
        links_dict = {}

        for link in links:
            if link != None:

                # remove first part link url, because identical everywhere, namely:
                # http://nl.dbpedia.org/resource/
                link_url = link.text.lstrip().rstrip()[31:]
                link_name = link['entity-name']

                if not links_dict.has_key(link_url):
                    links_dict[link_url] = {}
                    links_dict[link_url]['name'] = link_name
                    links_dict[link_url]['frequency'] = 1
                else:
                    links_dict[link_url]['frequency'] += 1

        links_list = []
        for link in links_dict:

            link_dict = {}
            link_dict['url'] = link
            #link_dict['name'] = links_dict[link]['name']
            link_dict['frequency'] = links_dict[link]['frequency']

            links_list.append(link_dict)

        speech_dict['speech'] = speech_clean
        speech_dict['doc'] = doc_id
        speech_dict['date'] = date
        speech_dict['title'] = title
        speech_dict['number'] = i
        speech_dict['entities'] = links_list
        speech_dict['speaker'] = speaker

        dict_list.append(speech_dict)
        i += 1

    return(dict_list)

def process_entities(dict_list):
    """
    Turns list of dictionaries containing speech info into list of dictionaries containing
    info of entities, in order to facilitate indexing on entities as well

    :param dict_list: list of dictionaries containing relevant information of speeches in xml file
    :return: list of dictionaries containing relevant information of entities in xml file
    """

    dict_entities={}
    for dictionary in dict_list:
       entities = dictionary['entities']
       speech_id = dictionary['speech_id']
       for entity in entities:
           url = entity['url']
           freq = entity['frequency']
           if not dict_entities.has_key(url):
               dict_entities[url] = {}
           dict_entities[url][speech_id] = freq

    list_entities = []
    for entity in dict_entities:
        entity_dict = {}
        entity_dict['url'] = entity
        entity_dict['speeches'] = []

        for speech in dict_entities[entity]:
            ind_speech_dict = {}
            ind_speech_dict['speech_id'] = speech
            ind_speech_dict['frequency'] = dict_entities[entity][speech]
            entity_dict['speeches'].append(ind_speech_dict)

        list_entities.append(entity_dict)

    return(list_entities)

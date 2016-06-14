"""

see everything in index:
http://localhost:9200/speech_index/speeches/_search?pretty=true&size=50

parameter maximum number results: size

"""
import json
from elasticsearch import Elasticsearch

es = Elasticsearch([{'host': 'localhost', 'port': 9200}])

# update the index to be able to query against it
#es.indices.refresh(index="speech_index")

def search_speeches(term, max):
    """
    :param term: term to query
    :param max: maximum number of hits
    :return: prints JSON file containing a ranking of speeches and for each speech we need <speech_id,score,date,title>

    API analogue:
    http://localhost:9200/speech_index/speeches/_search?pretty=true&size=100&q=speech:personen


    """

    to_ask = {
        "size" : max,
        "query" : {"match" : {"speech" : term}}
    }

    res = es.search(index="speech_index", body=to_ask)

    for hit in res['hits']['hits']:
        speech_id = hit['_source']['speech_id']
        score = hit['_score']
        date = hit['_source']['date']
        title = hit['_source']['title']

        hit_dict = dict()
        hit_dict['speech_id'] = speech_id
        hit_dict['score'] = score
        hit_dict['date'] = date
        hit_dict['title'] = title

        json_hit = json.dumps(hit_dict)

        print(json_hit)

def search_id(id):
    """
    :param id: speech_id
    :return: set of all Named Entities in that Speech
        + frequency of NE: {<NE_id, NE_Freq>}

    API analogue:
    http://localhost:9200/speech_index/speeches/_search?q=speech_id:nl.proc.ob.d.h-ek-19941995-14-490-512.1.12.2

    """

    res = es.search(index="speech_index", body={"query": {"match_phrase": {"speech_id": id}}})

    for hit in res['hits']['hits']:
        links = hit['_source']['links']

    entity_list = []
    for link in links:
        entity_list.append([link[1],link[2]])

    print(entity_list)

def search_entity(entity):
    """
    :param entity: wikipedia url of named entity
    :return: set of all speeches that contain that NE
        + frequency of NE: {<speech_id, NE_Freq>}

    API analogue:

    http://localhost:9200/speech_index/speeches/_search?q=links:%22http://nl.dbpedia.org/resource/NRC_Handelsblad%22

    """
    to_ask = {
        "query" : {"match" : {"links" : entity}}
    }

    res = es.search(index="speech_index", body=to_ask)

    frequencies_list = []
    for hit in res['hits']['hits']:
        speech_id = hit['_source']['speech_id']
        links = hit['_source']['links']
        for list in links:
            if list[1] == entity:
                frequency = list[2]
                frequencies_list.append([speech_id,frequency])

    print(frequencies_list)

# test cases

search_speeches('personen', 100)

#search_id("nl.proc.ob.d.h-ek-19941995-14-490-512.1.13.5")

#search_entity("http://nl.dbpedia.org/resource/NRC_Handelsblad")

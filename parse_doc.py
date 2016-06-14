"""
useful code (on dutch stemming):
https://gist.github.com/herrvonb/0a247aa7dfd0d155b418
https://github.com/6366295/uva_zoekmachines/blob/master/xml_to_esindex.py

TO DO: test cases for Dutch stemming/tokenization

QUESTION: concatenate p's into single speech? or consider individual p's instead of speeches?
    Currently, I only consider speeches as totalities, without separating paragraphs.

"""

import bs4
import lxml
from elasticsearch import Elasticsearch
import json

xml_doc = open('nl.proc.ob.d.h-ek-19941995-14-490-512.xml', 'r')
xml_string = xml_doc.read()
soup = bs4.BeautifulSoup(xml_string, 'xml')

# get document ID, date & title
doc_id = soup.identifier.string.lstrip().rstrip()
date = soup.date.string.lstrip().rstrip()
title = soup.title.string.lstrip().rstrip()

speeches = soup.find_all('speech')

# format speeches
dict_list = []

entities_dict = dict()

i = 1
for s in speeches:
    speech_dict = dict()
    id = str(s['pm:id'])
    speech_dict['speech_id'] = id
    speaker_function = s['pm:function']
    speaker_name = s['pm:speaker']
    speaker = speaker_function + ' ' + speaker_name

    paragraphs = s.find_all('p')
    speech_clean = ''

    # concatenate paragraphs
    for p in paragraphs:
        p_clean = p.string
        speech_clean += p_clean + '\n'

    links = s.find_all('link')
    links_dict = dict()

    for link in links:
        if link != None:
            link_url = link.text.lstrip().rstrip()
            link_name = link['entity-name']

            if not links_dict.has_key(link_name):
                links_dict[link_name] = dict()
                links_dict[link_name]['url'] = link_url
                links_dict[link_name]['frequency'] = 1
            else:
                links_dict[link_name]['frequency'] += 1

    links_list = []
    for link in links_dict:
        links_list.append([link, links_dict[link]['url'], links_dict[link]['frequency']])
        if not entities_dict.has_key(link):
            entities_dict[link] = dict()
            entities_dict[link]['id'] = link
            entities_dict[link]['url'] = links_dict[link]['url']
            entities_dict[link]['speeches'] = [[id, links_dict[link]['frequency']]]
        else:
            entities_dict[link]['speeches'].append([id, links_dict[link]['frequency']])

    str(links_list)

    speech_dict['speech'] = speech_clean
    speech_dict['doc'] = doc_id
    speech_dict['date'] = date
    speech_dict['title'] = title
    speech_dict['number'] = i
    speech_dict['links'] = links_list
    speech_dict['speaker'] = speaker

    dict_list.append(speech_dict)
    i += 1

# index speeches on server
es = Elasticsearch([{'host': 'localhost', 'port': 9200}])

if es.indices.exists("speech_index"):
    es.indices.delete(index="speech_index")

es.indices.create(index="speech_index",
                  body= {
  "settings": {
    "analysis": {
      "tokenizer":{
          "entity_tokenizer":{
              "type":"whitespace"
          }
      },
      "filter": {
        "dutch_stop": {
          "type":       "stop",
          "stopwords":  "_dutch_"
        },
        "dutch_stemmer": {
          "type":       "stemmer",
          "language":   "dutch"
        },
        "dutch_override": {
          "type":       "stemmer_override",
          "rules": [
            "fiets=>fiets",
            "bromfiets=>bromfiets",
            "ei=>eier",
            "kind=>kinder"
          ]
        }
      },
      "analyzer": {
        "dutch": {
          "tokenizer":  "standard",
          "filter": [
            "lowercase",
            "dutch_stop",
            "dutch_override",
            "dutch_stemmer"
          ]
        },
        "entities": {
            "tokenizer": "entity_tokenizer",
            "filter":[
                "lowercase"
            ]
        }
      }
    }
  },
"mappings":{
  "speeches" : {
      "properties" : {
          "speech_id" : {
              "type" : "string",
              "index" : "not_analyzed"
          },
          "speech" : {
              "type" : "string",
              "analyzer" : "dutch",
              "similarity" : "BM25"
          },
          "doc" : {
              "type" : "string",
              "index" : "not_analyzed"
          },
          "date" : {
              "type" : "string",
              "index" : "not_analyzed"
          },
          "title" : {
              "type" : "string",
              "index" : "not_analyzed"
          },
          "number" : {
              "type" : "integer",
              "index" : "not_analyzed"
          },
          "links" : {
              "type" : "string",
              "analyzer":"entities",
              "similarity" : "BM25"
          },
          "speaker" : {
              "type" : "string",
              "index":"not_analyzed"
          }
      }}}
})

for dict in dict_list:
    json_speech = json.dumps(dict)
    identifier = dict['number']

    # configure indexing, take care of tokenization for speech (standard, dutch) and
    # named entities (very simple one, just split words on space, dont change anything, only
    # for distinguishing between the different named entities) (hash?)

    es.index(index="speech_index", doc_type='speeches', id = identifier, body = json_speech)

es.indices.refresh(index="speech_index")

# index entities

if es.indices.exists("entity_index"):
    es.indices.delete(index="entity_index")

es.indices.create(index="entity_index",
                  body= {"settings" : {
                              "analysis": "custom"
                          },
                          "mappings" : {
                              "speeches" : {
                                  "properties" : {
                                      "url" : {
                                          "type" : "string",
                                          "index" : "not_analyzed"
                                      },
                                      "speeches" : {
                                          "type" : "string",
                                          "index" : "not_analyzed"
                                      },
                                      "id" : {
                                          "type" : "string",
                                          "index" : "not_analyzed"
                                      }
                                  }}}})

entities_list = []
k = 1
for dict in entities_dict:
    actual_dict = entities_dict[dict]
    actual_dict['number'] = k
    json_entity=json.dumps(actual_dict)
    es.index(index="entity_index", doc_type='entities', id = k, body = json_entity)
    k += 1

es.indices.refresh(index="entity_index")


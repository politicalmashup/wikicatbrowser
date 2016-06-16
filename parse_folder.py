"""
PARSE AND INDEX FOLDER OF XML FILES

"""

#import bs4
#import lxml
from elasticsearch import Elasticsearch
import json
from process_text import process_speeches,process_entities
import os
from settings import *

def index_folder(path, elasticsearch):
    """

    :param path: path to folder with files to be indexed
    :return:
    """

    if es.indices.exists("speech_index"):
        es.indices.delete(index="speech_index")

    es.indices.create(index="speech_index", body= settings_speeches)

    if es.indices.exists("entity_index"):
        es.indices.delete(index="entity_index")

    es.indices.create(index="entity_index", body= settings_entities)

    os.chdir(path)

    complete_list_speeches = []

    for file in os.listdir("."):
        if file != '.DS_Store':
            print(file)
            file_path = path+'/'+file
            complete_list_speeches.extend(process_speeches(file_path))

    i=1
    for dict in complete_list_speeches:
        json_speech = json.dumps(dict)
        print('Indexing speeches for' + dict['speech_id'])
        elasticsearch.index(index="speech_index", doc_type='speeches', id = i, body = json_speech)
        i+=1

    list_entities = process_entities(complete_list_speeches)

    for dict in list_entities:
        json_entity = json.dumps(dict)
        identifier = dict['url']
        print('Indexing entities for' + dict['speech_id'])
        elasticsearch.index(index="entity_index", doc_type='entities', id = identifier, body = json_entity)

    elasticsearch.indices.refresh(index="speech_index")
    elasticsearch.indices.refresh(index="entity_index")

es = Elasticsearch([{'host': 'localhost', 'port': 9200}])

#path = "/Users/Mathijs/Documents/School/MoL/IR Project/elastic-py/annotated-xml-nl.proc.ob"

path = "/Users/Mathijs/Documents/School/MoL/IR Project/elastic-py/test-folder"

index_folder(path, es)
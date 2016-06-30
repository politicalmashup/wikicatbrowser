"""
PARSE AND INDEX FOLDER OF XML FILES

Usage:

For processing and indexing speeches and entities of xml files in a folder:
python parse_folder.py --xml-directory [folder containing xml files] --process-directory [folder where to write processing files, location not important]



"""

from elasticsearch import Elasticsearch
import json
from process_text import process_speeches,process_entities
import os
from settings import *
import argparse

class Indexer():
    """
    Object for indexing folder of xml files

    """

    def __init__(self):
        #self.path_speeches = "/Users/Mathijs/Documents/School/MoL/IR_Project/elastic-py/complete_list_speeches.txt"
        #self.path_entities = "/Users/Mathijs/Documents/School/MoL/IR_Project/elastic-py/complete_list_entities.txt"
        #self.es = Elasticsearch([{'host': 'localhost', 'port': 9200}])

    def process_folder(self, path, entities):
        """
        Processes all xml files in folder to create list of jsons containing relevant information
        of speeches, does the same for indexing entities on separate index if told to do so

        :param path: path to folder with files to be indexed
        :param entities: boolean indicating if entities must be indexed separately
        :return:
        """

        os.chdir(path)
        complete_list_speeches = []

        for file in os.listdir("."):
            if file != '.DS_Store':
                print(file)
                file_path = path+'/'+file
                complete_list_speeches.extend(process_speeches(file_path))

        with open(self.path_speeches, 'w') as fout:
            json.dump(complete_list_speeches, fout)

        # make separate list of jsons for entities
        if entities == True:
            list_entities = process_entities(complete_list_speeches)
            with open(self.path_entities, 'w') as fout:
                json.dump(list_entities, fout)

    def index_folder(self, elasticsearch, entities):
        """
        Indexes list of jsons after processing to elasticsearch node, standardly for speeches
        and optionally for entities at a separate index

        :param elasticsearch: elasticsearch object (with host and port) where indexing is to take place
        :param entities: boolean indicating if entities must be indexed separately
        :return:
        """

        with open(self.path_speeches, 'r') as fout:
            complete_list_speeches = json.load(fout)

        if elasticsearch.indices.exists("speech_index"):
            elasticsearch.indices.delete(index="speech_index")

        elasticsearch.indices.create(index="speech_index", body= settings_speeches)

        # index speeches
        i=1
        for dictionary in complete_list_speeches:
            json_speech = json.dumps(dictionary)
            print('Indexing speeches for ' + dictionary['speech_id'])
            elasticsearch.index(index="speech_index", doc_type='speeches', id = i, body = json_speech)
            i+=1
        elasticsearch.indices.refresh(index="speech_index")

        # index entities
        if entities == True:
            if elasticsearch.indices.exists("entity_index"):
                elasticsearch.indices.delete(index="entity_index")

            elasticsearch.indices.create(index="entity_index", body= settings_entities)

            with open(self.path_entities, 'r') as fout:
                complete_list_entities = json.load(fout)

            for dictionary in complete_list_entities:
                json_entity = json.dumps(dictionary)
                identifier = dictionary['url']
                print('Indexing entities for ' + dictionary['url'])
                elasticsearch.index(index="entity_index", doc_type='entities', id = identifier, body = json_entity)

            elasticsearch.indices.refresh(index="entity_index")

    def process_index_everything(self, path_to_folder):
        """
        Does both processing and indexing

        :param path_to_folder: folder containing xml files of speeches
        :return:
        """

        es = Elasticsearch([{'host': 'localhost', 'port': 9200}])
        self.process_folder(path_to_folder, True)
        self.index_folder(es, True)

def main():
    commandline_parser = argparse.ArgumentParser("Add description.")
    commandline_parser.add_argument("--xml-directory", nargs = 1, default=[""], help="Specifies the path to the data directory.")
    commandline_parser.add_argument("--process-directory", nargs = 1, default=[""], help="Specifies the path to the processed files.")
    args = vars(commandline_parser.parse_args())
    xml_directory = args["xml_directory"][0]
    process_directory = args["process_directory"][0]

    if xml_directory and process_directory:
        indexer = Indexer()
        indexer.path_speeches = process_directory + "complete_list_speeches.txt"
        indexer.path_entities = process_directory + "complete_list_entities.txt"
        indexer.process_index_everything(xml_directory)

if __name__ == '__main__':
    main()


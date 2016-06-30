"""
Elasticsearch settings
"""

settings_speeches = {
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
                  "type" : "date"
              },
              "title" : {
                  "type" : "string",
                  "index" : "not_analyzed"
              },
              "number" : {
                  "type" : "integer",
                  "index" : "not_analyzed"
              },
              "entities" : {
                  "type" : "nested",
                  "properties":{
                      "entity-name":{
                          "type":"string"
                      },
                      "url":{
                          "type":"string",
                          "analyzer":"entities",
                          "similarity" : "BM25"
                      },
                      "frequency":{
                          "type":"integer"
                      }
                  }
              },
              "speaker" : {
                  "type" : "string",
                  "index":"not_analyzed"
              }
          }}}
    }

settings_entities= {
      "settings": {
        "analysis": {
          "tokenizer":{
              "entity_tokenizer":{
                  "type":"whitespace"
              }
          },
          "analyzer": {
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
      "entities" : {
          "properties" : {
              "url" : {
                  "type" : "string",
                  "analyzer" : "entities"
              },
              "speeches" : {
                  "type" : "nested",
                  "properties":{
                      "speech_id":{
                          "type":"string"
                      },
                      "frequency":{
                          "type":"integer"
                      }
                  }
              }
          }}}
    }
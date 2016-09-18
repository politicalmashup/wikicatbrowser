import requests
import json
import log_handler
from time import sleep

logger = log_handler.generate_logger("elasticsearch_handler")

baseuri = 'http://localhost:9200/speech_index/speeches/_search?pretty=true'


def search_key(json, key):
  sub_iter = []
  if isinstance(json, dict):
    if key in json:
      yield json[key]
    sub_iter = json.values()
  if isinstance(json, list):
    sub_iter = json
  for x in sub_iter:
    for y in search_key(x, key):
      yield y



def getspeechdate(speechid):
  uri = baseuri
  query =json.dumps({
        "query": {
            "match_phrase": {
                "speech_id": speechid
            }
        }
    })
  date = "2000-01-01"
  flag = True
  cnt = 5
  while flag and cnt > 0:
    try:
      uri += '&fields=date'
      response = requests.get(uri, data=query)
      flag = False
      date_gen = search_key(response.json(), "date")
      date = next(date_gen)[0]
    except requests.exceptions.ConnectionError:
      sleep(5)
      print("waiting...")
      cnt -=1

  if flag:
    logger.error("Connection refused")
    logger.error("curl -XGET \'" + str(baseuri) + "\' -d \'" + str(query) + "\'")

  return date


def getspeechtitle(speechid):
  uri = baseuri
  query =json.dumps({
        "query": {
            "match_phrase": {
                "speech_id": speechid
            }
        }
    })
  title = speechid
  flag = True
  cnt = 5
  while flag and cnt > 0:
    try:
      uri += '&fields=title'
      response = requests.get(uri, data=query)
      flag = False
      title_gen = search_key(response.json(), "title")
      title  = next(title_gen)[0]
    except requests.exceptions.ConnectionError:
      sleep(5)
      print("waiting...")
      cnt -=1

  if flag:
    logger.error("Connection refused")
    logger.error("curl -XGET \'" + str(baseuri) + "\' -d \'" + str(query) + "\'")

  # return title[:40] + "..."
  return title



def dosearch(qString, resSize):
  uri = baseuri
  query =json.dumps({
        "query": {
            "match": {
                "speech": qString
            }
        }
    })
  uri += '&size=' + str(resSize)
  uri += '&fields=' + "speech_id"
  logger.info('URI: ' + uri)
  response = requests.get(uri, data=query)
  response_json = response.json()
  #max_score = float(response_json["hits"]["max_score"])
  speeches = {}
  size = 0
  for hit in response_json["hits"]["hits"]:
    if size > resSize:
      break
    size +=1
    score = float(hit["_score"])
    id = hit["fields"]["speech_id"][0]
    speeches[id] = score
  return speeches



def getspeech(speech_id):
  uri = baseuri
  ################

  query = json.dumps({
    "query": {
      "match_phrase": {
        "speech_id": speech_id
      }
    }
  })
  ################
  response = requests.get(uri, data=query)
  return response.json()

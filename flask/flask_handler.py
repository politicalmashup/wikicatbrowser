from flask import Flask, render_template, request, jsonify
import requests
import json
import logging
from logging.handlers import RotatingFileHandler
# print("loading sh in fh")
import scores_handler
from scores_handler import graph_handler
from scores_handler import elasticsearch_handler

baseuri = 'http://localhost:9200/speech_index/speeches/_search?pretty=true'



app = Flask(__name__)


def set_default(obj):
  if isinstance(obj, set):
    return list(obj)
  raise TypeError


@app.route('/')
def about():
    # app.logger.warning('A warning message is sent.')
    # app.logger.error('An error message is sent.')
    app.logger.info("working...")
    return "working...!\n"


@app.route('/getallcats')
def getallcats():
  app.logger.info('gets all cats: ' + request.path)
  cats =[c.replace('_', ' ') for c in graph_handler.categories]
  cats_json = json.dumps(cats, default=set_default)
  return cats_json


@app.route('/getcats', methods=['GET'])
def getcats():
  app.logger.info('gets substr: ' + request.path)
  if 'substr' not in request.args:
    return 'no cat is given...\n'
  substr = request.args.get('substr')
  catlist = list(graph_handler.categories)
  match_cats = [s.replace('_', ' ') for s in catlist if substr.lower() in s.replace('_', ' ').lower()]
  match_cats_json = json.dumps(match_cats)
  return match_cats_json


@app.route('/getsubnodes', methods=['GET'])
def getsubnodes():
  app.logger.info('get subnodes request: ' + request.path)
  ################
  if 'catid' not in request.args:
    return 'no catid is given...\n'
  catid = request.args.get('catid')
  if catid not in graph_handler.categories:
    return 'catid not found...\n'
  subnodes = []
  for id in graph_handler.catedges[catid]:
    type = "terminal"
    if id in graph_handler.catedges:
      type = "non-terminal"
    name = id.replace('_', ' ')
    importance = scores_handler.catscores[id]["importance"]
    recency = scores_handler.catscores[id]["recency"]
    node = {"name":name, "id": id, "type":type, "importance":importance, "recency":recency}
    subnodes.append(node)
  subnodes_json = json.dumps(subnodes)
  return subnodes_json


@app.route('/getcatinfo', methods=['GET'])
def getcatinfo():
  app.logger.info('get catinfo request: ' + request.path)
  ################
  if 'catid' not in request.args:
    return 'no catid is given...\n'
  catid = request.args.get('catid')
  if catid not in graph_handler.categories:
    return 'catid not found...\n'
  importance = scores_handler.catscores[catid]["importance"]
  recency = scores_handler.catscores[catid]["recency"]
  name = catid.replace('_', ' ')
  type = "terminal"
  if catid in graph_handler.catedges:
    type = "non-terminal"
  node = {"name":name,  "type":type, "importance":importance, "recency":recency}
  node_json = json.dumps(node)
  return node_json


@app.route('/getentnum', methods=['GET'])
def getentnum():
  app.logger.info('get ent num request: ' + request.path)
  ################
  if 'catid' not in request.args:
    return 'no catid is given...\n'
  catid = request.args.get('catid')
  if catid not in graph_handler.categories:
    return 'catid not found...\n'
  entnum = len(graph_handler.catEnt[catid])
  return str(entnum)


@app.route('/getspeechnum', methods=['GET'])
def getspeechnum():
  app.logger.info('get speech num request: ' + request.path)
  ################
  if 'entid' not in request.args:
    return 'no entid is given...\n'
  ################
  entid = request.args.get('entid')
  if entid not in graph_handler.entities:
    return 'entid not found...\n'
  speechnum = len(scores_handler.entSpeech["@_" + entid])
  return str(speechnum)


@app.route('/getsubents', methods=['GET'])
def getsubents():
  app.logger.info('get subents request: ' + request.path)
  print(request.args)
  ################
  if 'catid' not in request.args:
    return 'no catid is given...\n'
  ################
  size = 100
  if 'size' in request.args:
    size = int(request.args.get('size'))
  ################
  catid = request.args.get('catid')
  print(catid)
  if catid not in graph_handler.categories:
    return 'catid not found...\n'
  subents = []
  subentsid = graph_handler.catEnt[catid]
  for entid in subentsid:
    speechNum = len(scores_handler.entSpeech[entid])
    name = entid.replace("@_","").replace('_', ' ')
    ent = {"name":name, "id": entid.replace("@_","").strip(), "speechNum":speechNum }
    subents.append(ent)
    sorted_subents = sorted(subents, key=lambda k: k['speechNum'], reverse=True)
  subents_json = json.dumps(sorted_subents[:size])
  return subents_json


@app.route('/getsubspeech', methods=['GET'])
def getsubspeech():
  app.logger.info('get subspeech request: ' + request.path)
  ################
  if 'entid' not in request.args:
    return 'no entid is given...\n'
  ################
  size = 100
  if 'size' in request.args:
    size = int(request.args.get('size'))
  ################
  entid = request.args.get('entid')
  if entid not in graph_handler.entities:
    return 'entid not found...\n'
  subspeeches = []
  for sp in scores_handler.ent_speechfreq["@_"+entid]:
    subspeeches.append({"id": sp["id"], "frequency":int(sp["frequency"]), "title": elasticsearch_handler.getspeechtitle(sp["id"])})
  sorted_subspeeches = sorted(subspeeches, key=lambda k: k['frequency'], reverse=True)
  subspeeches_json = json.dumps(sorted_subspeeches[:size])
  return subspeeches_json


@app.route('/dosearchallcat', methods=['GET'])
def dosearchallcat():
  app.logger.info('get dosearchallcat request: ' + request.path)
  ################
  if 'query' not in request.args:
        return 'no query word is given...\n'
  qString = request.args.get('query')
  ################
  # resSize = '10'
  # if 'size' in request.args:
  #   resSize = request.args.get('size')
  ################
  # fields = 'speech_id'
  # if 'fields' in request.args:
  #   fields = request.args.get('fields')
  ################
  scores_handler.setcatscores_search(qString)
  catscores_search = scores_handler.catscores_search
  if 'catid' in request.args:
    cid = request.args.get('catid')
    if cid not in graph_handler.categories:
      return 'catid not found...\n'
    catscore = {"rawscore" : catscores_search[cid],
                "normalizedscore" : scores_handler.catscores_search_normalized[cid],
                "logscore" : scores_handler.catscores_search_log[cid]}
    catscores_search_json = json.dumps(catscore)
  else:
    catscores_search_list = []
    for catId, score in catscores_search.items():
      # catscores_search_list.append({"id": catId, "score": score})
      catscores_search_list.append({"id": catId, "rawscore": catscores_search[catId],
      "normalizedscore": scores_handler.catscores_search_normalized[catId],
      "logscore": scores_handler.catscores_search_log[catId]})

    catscores_search_json = json.dumps(catscores_search_list)
  return catscores_search_json

if __name__ == "__main__":
  handler = RotatingFileHandler('flask_handler.log', maxBytes=10000, backupCount=1)
  handler.setLevel(logging.INFO)
  app.logger.addHandler(handler)
  app.debug = True
  app.run(host='0.0.0.0', port=80)

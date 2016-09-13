import json
import datetime
from dateutil.relativedelta import relativedelta
import os.path
import logging
import math
import log_handler
# print("loading gh in sh")
import graph_handler
# print("loading eh in sh")
import elasticsearch_handler
from collections import defaultdict

logger = log_handler.generate_logger("scores_handler")
logging.getLogger("requests").setLevel(logging.WARNING)
logging.getLogger("urllib3").setLevel(logging.WARNING)

def gettimediff_inmonth(date):
  date_object = datetime.datetime.strptime(date, '%Y-%m-%d')
  date_object_now = datetime.datetime.now()
  # diff = relativedelta(date_object_now, date_object)
  diff = date_object_now -  date_object
  diff_month = diff.days / 30
  return diff_month


def catscores_normalizer(catscores):
  normalized_catscore = {}
  sum_recency = 0
  sum_importance = 0
  for id,scores in catscores.items():
    # if id is "Wikipedia:Commonscat_zonder_sitelink_op_Wikidata":
    #   continue
    sum_importance += scores["importance"]
    sum_recency += scores["recency"]
  for cat,scores in catscores.items():
    # if id is "Wikipedia:Commonscat_zonder_sitelink_op_Wikidata":
    #   normalized_catscore[cat] = {"importance": 1.0, "recency": 1.0}
    #   continue
    normalized_catscore[cat] = {"importance": scores["importance"]/sum_importance
                                , "recency": scores["recency"]/sum_recency}
  return normalized_catscore


def set_entscores():
  with open('complete_list_entities', "rt") as data_file:
    data = json.load(data_file)
    logger.info("num of all entities: " + str(len(data)))
    cnt = len(data)
    for item in data:
      cnt -=1
      if cnt % 100 == 0:
        print(cnt)
      eId = item["url"]
      if eId not in graph_handler.entities:
        # logger.error(eId + " is not in graph_handler.entities")
        continue
      eId = "@_"+ eId
      freqsum = 0
      diffsum = 0
      sps = []
      sids = []
      for s in item["speeches"]:
        sId = s["speech_id"]
        timediff = gettimediff_inmonth(elasticsearch_handler.getspeechdate(sId))
        freq = s["frequency"]
        sps.append({"id": sId, "frequency": freq})
        sids.append(sId)
        freqsum += freq
        diffsum += timediff
      importance = freqsum
      recency = 1/(diffsum/len(item["speeches"]))
      entscores[eId] = {"importance" : importance, "recency" : recency}
      ent_speechfreq[eId] = sps
      entSpeech[eId] = sids


entscores = {}
catscores = {}
ent_speechfreq = {}
entSpeech= {}
speechEnt = {}
speechCat = {}
catSpeech = {}



def get_catscores():
  catscores = {}
  logger.info("num of all cats: " + str(len(graph_handler.catEnt)))
  for cat,ents in graph_handler.catEnt.items():
    cat_importance = 0
    cat_recency = 0
    for ent in ents:
      cat_importance += entscores[ent]["importance"]
      cat_recency += entscores[ent]["recency"]
    cat_importance = cat_importance/len(ent)
    cat_recency = cat_recency/len(ent)
    cat_importance = math.log2(cat_importance)
    cat_recency = math.log2(cat_recency)
    catscores[cat] = {"importance": cat_importance, "recency": cat_recency}
  # catscores = catscores_normalizer(catscores)
  return catscores




def get_speech_cat():
  for cat,ents in graph_handler.catEnt.items():
    sps = []
    for ent in ents:
      sps.extend(entSpeech[ent.strip()])
    catSpeech[cat.strip()] = sps
  speechCat = graph_handler.getRevDict(catSpeech)
  return catSpeech, speechCat


def catscores_search_normalizer(catscores_search):
  normalized_catscores_search = {}
  normalized_catscores_search = defaultdict(lambda: 0, normalized_catscores_search)
  sum_scores = 0
  for _,score in catscores_search.items():
    sum_scores += score
  for cat,score in catscores_search.items():
    normalized_catscores_search[cat] = score/sum_scores
  return normalized_catscores_search


def catscores_search_loger(catscores_search):
  loged_catscores_search = {}
  loged_catscores_search = defaultdict(lambda: 0, loged_catscores_search)
  for cat,score in catscores_search.items():
    loged_catscores_search[cat] = math.log2(score)
  return loged_catscores_search




catscores_search = {}
catscores_search = defaultdict(lambda: 0, catscores_search)

catscores_search_normalized = {}
catscores_search_normalized = defaultdict(lambda: 0, catscores_search_normalized)

catscores_search_log = {}
catscores_search_log = defaultdict(lambda: 0, catscores_search_log)


current_query = ""

def setcatscores_search(qString):
  global current_query
  global catscores_search
  if current_query == qString:
    logger.info("no new query...")
    return
  else:
    logger.info("searching....")
    current_query = qString
    raw_catscores_search= {}
    raw_catscores_search = defaultdict(lambda: 0, raw_catscores_search)
    resSize = 100
    speeches = elasticsearch_handler.dosearch(qString, resSize)
    cnt = 0
    for sId, sscore in speeches.items():
      if sId not in speechCat:
        cnt +=1
        continue
      for catId in speechCat[sId]:
        raw_catscores_search[catId] = raw_catscores_search[catId] + sscore
    logger.warning("num of all and num of not included retrieved speeches: " + str(len(speeches)) + " - " + str(cnt))
    catscores_search = raw_catscores_search
    catscores_search_normalized = catscores_search_normalizer(raw_catscores_search)
    catscores_search_log = catscores_search_loger(raw_catscores_search)



if not os.path.isfile('entscores.txt')or not os.path.isfile('ent_speechfreq.txt') \
    or not os.path.isfile('entspeech.txt')  or not os.path.isfile('speechent.txt'):
  set_entscores()
  speechEnt = graph_handler.getRevDict(entSpeech)
  with open('entscores.txt', 'wt') as outfile:
    for e,s in entscores.items():
        outfile.write(e + '|' + str(s["importance"]) + '|' + str(s["recency"]) + "\n")
  with open('ent_speechfreq.txt', 'wt') as outfile:
    for e,sps in ent_speechfreq.items():
      line = []
      for sp in sps:
        line.append(str(sp["id"]) + ":" +  str(sp["frequency"]))
      outfile.write(e + '||' + "|".join(line) + "\n")

  with open('entspeech.txt', 'wt') as outfile:
    for ent,sps in entSpeech.items():
        outfile.write(ent + "||" +  '|'.join(sps) + "\n")

  with open('speechent.txt', 'wt') as outfile:
    for sp, ents in speechEnt.items():
        outfile.write(sp + "||" +  '|'.join(ents) + "\n")
  logger.info("entscores, entspeech, and speechent HAVE BEEN GENERATED...!")
else:
  with open('entscores.txt', 'rt') as infile:
    for line in infile:
      entscores[line.strip().split('|')[0].strip()] = {"importance": int(line.split('|')[1].strip()),
                                                       "recency": float(line.split('|')[2].strip())}
  with open('ent_speechfreq.txt', 'rt') as infile:
    for line in infile:
      e = line.strip().split('||')[0].strip()
      sps = []
      for speechfreq in line.split('||')[1].split('|'):
        sId = speechfreq.split(":")[0].strip()
        freq = int(speechfreq.split(":")[1].strip())
        sps.append({"id": sId.strip(), "frequency": freq})
      ent_speechfreq[e] = sps

  with open('entspeech.txt', 'rt') as infile:
      for line in infile:
        ent = line.strip().split('||')[0]
        sps = line.strip().split('||')[1].split('|')
        entSpeech[ent.strip()] = sps
  with open('speechent.txt', 'rt') as infile:
      sp = line.strip().split('|')[0]
      ents = line.strip().split('||')[1].split('|')
      speechEnt[sp.strip()] = ents
  logger.info("entscores, entspeech, and speechent HAVE BEEN LOADED...!")



if not os.path.isfile('catscores.txt'):
  catscores = get_catscores()
  with open('catscores.txt', 'wt') as outfile:
    for c,s in catscores.items():
        outfile.write(c + '|' + str(s["importance"]) + '|' + str(s["recency"]) + "\n")
  logger.info("catscores HAS BEEN GENERATED...!")
else:
  with open('catscores.txt', 'rt') as infile:
    for line in infile:
      catscores[line.strip().split('|')[0].strip()] = {"importance": float(line.split('|')[1].strip()),
                                            "recency": float(line.split('|')[2].strip())}
  logger.info("catscores HAS  BEEN LOADED...!")




if not os.path.isfile('catspeech.txt') or not os.path.isfile('speechcat.txt'):
  catSpeech, speechCat = get_speech_cat()
  with open('catspeech.txt', 'wt') as outfile:
    for cat, sps in catSpeech.items():
      outfile.write(cat + "||" + '|'.join(sps) + "\n")

  with open('speechcat.txt', 'wt') as outfile:
    for sp, cats in speechCat.items():
      outfile.write(sp + "||" + '|'.join(cats) + "\n")
  logger.info("catspeech and speechcat HAVE BEEN GENERATED...!")
else:
  with open('catspeech.txt', 'rt') as infile:
    for line in infile:
      cat = line.strip().split('||')[0]
      sps = line.strip().split('||')[1].split('|')
      catSpeech[cat.strip()] = sps
  with open('speechcat.txt', 'rt') as infile:
    for line in infile:
      sp = line.strip().split('||')[0]
      cats = line.strip().split('||')[1].split('|')
      speechCat[sp.strip()] = cats

  logger.info("catspeech and speechcat HAVE BEEN LOADED...!")

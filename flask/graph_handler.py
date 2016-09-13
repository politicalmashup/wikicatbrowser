#!/usr/bin/python

import pymysql
import logging
import json
import os.path
import log_handler

logger = log_handler.generate_logger("graph_handler")


hostname = 'localhost'
username = 'root'
password = ''

page_conn = pymysql.connect(host= hostname,
                                   user= username,
                                   password= password,
                                   db='nl_page',
                                   charset='utf8mb4',
                                   cursorclass=pymysql.cursors.DictCursor)

cat_conn = pymysql.connect(host= hostname,
                                   user= username,
                                   password= password,
                                   db='nl_categorylinks',
                                   charset='utf8mb4',
                                   cursorclass=pymysql.cursors.DictCursor)

def get_page_id(page_title) :
  sql = "select page_id from page where page_namespace = 0 and page_title=\"" + page_title + "\""
  try:
    with page_conn.cursor() as cur:
      cur.execute(sql)
      return cur.fetchone()["page_id"]
  except Exception as e:
    logging.error(str(e)  + "\n" + "sql query: \n" + sql)
  # finally:
  #   conn.close()

def get_cat_id(cat_title) :
  sql = "select page_id from page where page_namespace = 14 and page_title=\"" + cat_title + "\""
  try:
    with page_conn.cursor() as cur:
      cur.execute(sql)
      return cur.fetchone()["page_id"]
  except Exception as e:
    logging.error(str(e)  + "\n" + "sql query: \n" + sql)
  # finally:
  #   conn.close()


def get_cats(id) :
  # cats = []
  sql = "select cl_to from categorylinks where cl_from = " + str(id);
  try:
    with cat_conn.cursor() as cur:
      cur.execute(sql)
      return [clto["cl_to"].decode("utf-8").strip() for clto in cur.fetchall()]
      # for cl_to in cur.fetchall():
      #   cats.append(cl_to["cl_to"])
      # return cats
  except Exception as e:
    logging.error(str(e) + "\n" + "sql query: \n" + sql)
  # finally:
  #   conn.close()
  # return get_cats(cat_conn, page_id)


def add_cats_of_an_entity(entity_title):
  entity_id = get_page_id(entity_title)
  cats = get_cats(entity_id)
  add_cats_info("@_"+entity_title,cats)


def add_cats_info(node, cats):
  if not cats:
    return
  else:
    nodes.add(node.strip())
    if node.startswith("@_"):
      entities.add(node.replace("@_","").strip())
    else:
      categories.add(node.strip())
      for cat in cats:
        if not cat.startswith("@_"):
          # if node.strip() not in revcatedges:
          catedges.setdefault(cat.strip(), []).append(node.strip())
            # revcatedges.setdefault(node.strip(), []).append(cat.strip())

    for cat in cats:
      # if node.strip() not in revedges:
      edges.setdefault(cat.strip(), []).append(node.strip())
        # revedges.setdefault(node.strip(), []).append(cat.strip())

    for cat in cats:
      if cat in nodes:
        # print("cat ", cat, "already fetche...")
        continue
      cat_id = get_cat_id(cat.strip())
      cats_of_cats = get_cats(cat_id)
      add_cats_info(cat.strip(), cats_of_cats)

def json_reader():
  with open('complete_list_entities', "rt") as data_file:
    data = json.load(data_file)
    for e in data:
      eId = e["url"]
      if len(eId) > 1 :
        add_cats_of_an_entity(eId.strip())


def getRevDict(dict):
  revdict = {}
  for key, value in dict.items():
      for item in value:
        revdict.setdefault(item, []).append(key)
  return  revdict


def getAllEnt(node, ents=None, seennodes=None):
  if ents is None:
    ents = []
  if seennodes is None:
    seennodes = []
  if node not in edges:
    if node.startswith("@_"):
      ents.append(node.strip())
    else:
      logging.error("Wierd! a non entity leaf: " + node)
  else:
    for subnode in edges[node]:
      if subnode in seennodes:
        continue
      else:
        seennodes.append(subnode)
        getAllEnt(subnode.strip(), ents, seennodes)
  return ents



def ent_cat_creator():
  cnt = len(categories)
  for cat in categories:
    cnt -=1
    if cnt % 100 == 0:
      print(str(cnt) + " : " + cat.strip())
    ents = getAllEnt(cat.strip())
    catEnt[cat.strip()] = ents
  entCat = getRevDict(catEnt)
  return catEnt, entCat



nodes = set()
edges = {}
# revedges = {}
catedges = {}
# revcatedges = {}
categories = set()
entities = set()
entCat = {}
catEnt = {}


if not os.path.isfile('nodes.txt') or not os.path.isfile('cats.txt')\
    or not os.path.isfile('entities.txt') or not os.path.isfile('edges.txt') \
    or not os.path.isfile('catedges.txt'):
  json_reader()
  with open('nodes.txt', 'wt') as outfile:
    for node in nodes:
      outfile.write(node + "\n")

  with open('cats.txt', 'wt') as outfile:
    for cat in categories:
      outfile.write(cat + "\n")

  with open('entities.txt', 'wt') as outfile:
    for ent in entities:
      outfile.write(ent + "\n")

  with open('edges.txt', 'wt') as outfile:
    for source in edges.keys():
      for target in edges[source]:
        outfile.write(source + '|' + target + "\n")

  with open('catedges.txt', 'wt') as outfile:
    for source in catedges.keys():
      for target in catedges[source]:
        outfile.write(source + '|' + target + "\n")
  print("GRAPH HAS BEEN MADE...!")

else:

  with open('nodes.txt', 'rt') as infile:
    for line in infile: #.readlines():
      nodes.add(line.strip())

  with open('cats.txt', 'rt') as infile:
    for line in infile:
      categories.add(line.strip())


  with open('entities.txt', 'rt') as infile:
    for line in infile:
      entities.add(line.strip())

  with open('edges.txt', 'rt') as infile:
    for line in infile:
      st = line.split('|')
      edges.setdefault(st[0].strip(), []).append(st[1].strip())

  with open('catedges.txt', 'rt') as infile:
    for line in infile:
      st = line.split('|')
      catedges.setdefault(st[0].strip(), []).append(st[1].strip())

  logger.info("GRAPH HAS BEEN LOADED...!")


if not os.path.isfile('catent.txt') or not os.path.isfile('entcat.txt'):
  catEnt, entCat = ent_cat_creator()
  with open('catent.txt', 'wt') as outfile:
    for cat, ents in catEnt.items():
        outfile.write(cat + "||" +  '|'.join(ents) + "\n")

  with open('entcat.txt', 'wt') as outfile:
    for ent,cats in entCat.items():
        outfile.write(ent + "||" +  '|'.join(cats) + "\n")
  logger.info("entcat and catent HAVE BEEN MADE...!")
else:
  with open('catent.txt', 'rt') as infile:
    for line in infile:
      cat = line.strip().split('||')[0]
      ent = line.strip().split('||')[1].split('|')
      catEnt[cat.strip()] = ent
  with open('entcat.txt', 'rt') as infile:
    ent = line.strip().split('|')[0]
    cat = line.strip().split('||')[1].split('|')
    entCat[ent.strip()] = cat
  logger.info("entcat and catent HAVE BEEN LOADED...!")
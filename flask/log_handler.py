import logging

def generate_logger(name):
  logFormatter = logging.Formatter("%(asctime)s [%(threadName)-12.12s] [%(levelname)-5.5s]  %(message)s")
  fileHandler = logging.FileHandler("{0}/{1}.log".format("./", name))
  fileHandler.setFormatter(logFormatter)
  consoleHandler = logging.StreamHandler()
  consoleHandler.setFormatter(logFormatter)
  logger = logging.getLogger()
  if logger.handlers:
    logger.handlers = []
  logger.setLevel(logging.INFO)
  logger.addHandler(fileHandler)
  logger.addHandler(consoleHandler)
  return  logger

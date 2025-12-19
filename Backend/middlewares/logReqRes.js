import logger from "./logger.js";

function logReqRes(req, res, next) {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;

    logger.info({
      ip: req.ip,
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      responseTime: `${duration}ms`
    });
  });

  next();
}

export default logReqRes;

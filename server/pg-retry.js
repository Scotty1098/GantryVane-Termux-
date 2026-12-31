function isWriteQuery(sql) {
  // PostgreSQL data-modifying CTEs begin with WITH. Until SQL is parsed
  // structurally, treat every WITH statement as non-retryable so a write
  // hidden inside a CTE can never be replayed after an ambiguous disconnect.
  return /^\s*(INSERT|UPDATE|DELETE|WITH)\b/i.test(String(sql || ""));
}

function isReadQuery(sql) {
  // WITH is deliberately excluded: it may contain INSERT/UPDATE/DELETE.
  return /^\s*(SELECT|SHOW|EXPLAIN)\b/i.test(String(sql || ""));
}

function neverReachedServer(error) {
  const code = String(error && error.code ? error.code : "");
  const message = String(error && error.message ? error.message : error || "");
  if (/^(ECONNREFUSED|ENOTFOUND|EAI_AGAIN)$/.test(code)) return true;
  return /ECONNREFUSED|ENOTFOUND|EAI_AGAIN|getaddrinfo|connect ETIMEDOUT|Connection terminated due to connection timeout/i.test(message);
}

function isConnectionError(error) {
  const code = String(error && error.code ? error.code : "");
  const message = String(error && error.message ? error.message : error || "");
  if (/^(ECONNRESET|ECONNREFUSED|ETIMEDOUT|EPIPE|ENOTFOUND|EAI_AGAIN|57P01|57P02|57P03|08000|08001|08003|08004|08006)$/.test(code)) {
    return true;
  }
  return /connection terminated|connection timeout|timeout expired|server closed the connection|Client has encountered a connection error|terminating connection|Connection ended|not queryable|Query read timeout|Connection terminated unexpectedly/i.test(message);
}

function shouldRetryQuery(sql, error) {
  if (isWriteQuery(sql)) return false;
  if (neverReachedServer(error)) return true;
  return isReadQuery(sql) && isConnectionError(error);
}

module.exports = {
  isWriteQuery,
  isReadQuery,
  neverReachedServer,
  isConnectionError,
  shouldRetryQuery
};

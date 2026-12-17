#!/usr/bin/env bash
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" == true && "${RUNNER_OS:-}" == Linux && "${RUNNER_ENVIRONMENT:-}" == github-hosted ]] || exit 2
mkdir -p evidence
cid=''
cleanup() {
  rc=$?; trap - EXIT
  if [[ -n "$cid" ]]; then docker rm -fv "$cid" > evidence/cleanup.log 2>&1 || rc=1; fi
  printf 'exit=%s\nproduction=NO-GO\nd7=HOLD\nexecution_authority=false\n' "$rc" > evidence/status.txt
  (cd evidence; sha256sum *.log status.txt > SHA256SUMS.txt)
  exit "$rc"
}
trap cleanup EXIT
image=postgres:17
# Public synthetic image only; record resolved digest, not production equivalence.
docker pull "$image" > evidence/image.log 2>&1
docker image inspect --format '{{.Id}} {{json .RepoDigests}}' "$image" >> evidence/image.log
cid=$(docker run -d --network none --pull never -e POSTGRES_PASSWORD="$(openssl rand -hex 32)" "$image")
[[ $(docker inspect --format '{{.HostConfig.NetworkMode}}' "$cid") == none ]]
[[ $(docker inspect --format '{{len .HostConfig.Binds}}' "$cid") == 0 ]]
for i in {1..60}; do docker exec "$cid" pg_isready -U postgres >/dev/null 2>&1 && break; sleep 2; done
docker exec "$cid" pg_isready -U postgres
docker exec -i "$cid" psql -X -U postgres -d postgres -v ON_ERROR_STOP=1 -At < synthetic.sql > evidence/test.log 2>&1
grep -Fx SYNTHETIC_ACL_FORWARD_INVERSE_PASS evidence/test.log

# infra

Reserved for deployment assets (Dockerfiles, reverse-proxy config, backup
scripts). Local infrastructure currently lives in the root
[`docker-compose.yml`](../docker-compose.yml) (PostgreSQL + Redis only).
App containers are added once deployment targets are decided (see ADR 0001).

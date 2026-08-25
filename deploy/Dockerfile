# GST HARNESS web platform - production image
# Context: workspace root (../ from this file). Ships the pre-built app
# (source + node_modules + apps/web/dist) from gst-harness/, Python for the
# gst-automation engine the agent drives, and runs as the host uid so the
# mounted workspace and $GSTH_HOME keep their ownership.
FROM node:22-bookworm-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      python3-minimal ca-certificates git bash procps tini socat curl \
 && rm -rf /var/lib/apt/lists/*

# the gst-automation engine targets Python 3.14 (matches the host runtime);
# bookworm's python3 is 3.11 and cannot parse it. Install CPython 3.14 via uv
# and shadow /usr/local/bin/python3 with it.
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
# uv installs BOTH cpython-3.14-... (stub) and cpython-3.14.<patch>-... (real);
# link the versioned tree as /opt/py314 and PATH it (not the binary: a symlink
# outside the tree breaks CPython prefix resolution and the stdlib vanishes)
RUN set -eux; rm -rf /usr/local/bin/python3 /usr/local/bin/python; \
    UV_PYTHON_INSTALL_DIR=/opt/python uv python install 3.14; \
    ln -s /opt/python/cpython-3.14.[0-9]*-linux-x86_64-gnu /opt/py314; \
    test -x /opt/py314/bin/python3; \
    /opt/py314/bin/python3 -c 'import json, decimal; print("stdlib ok")'
ENV PATH="/opt/py314/bin:${PATH}"
# login shells (bash -l) reset PATH from /etc/profile; keep 3.14 first there too
RUN echo 'export PATH="/opt/py314/bin:$PATH"' > /etc/profile.d/00-py314.sh

# the base image's `node` user is uid/gid 1000 - same as the host `arun`
# that owns the mounted workspace and $GSTH_HOME, so volumes stay writable

COPY --chown=node:node gst-harness /app

USER node
WORKDIR /app
ENV NODE_ENV=production \
    GSTH_HOME=/home/arun/.gsth \
    HOME=/home/arun

EXPOSE 3080

# loopback bind only: the app blocks 0.0.0.0 by design; compose runs
# host networking so the published address is the host's own loopback
COPY --chown=node:node deploy/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["/entrypoint.sh"]

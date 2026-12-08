"""The caller's IP for the login and register limits."""

from ipaddress import ip_address

from flask import request

# Shared bucket when the server reports no peer (never behind gunicorn).
UNKNOWN_IP = "::"


def client_ip() -> str:
    """The peer address; behind nginx, ProxyFix has set it from
    X-Forwarded-For (PROXY_HOPS). Anything that is not an IP shares
    one bucket, so it can't dodge the limit."""
    # inet has no IPv6 zone ids (fe80::1%eth0): drop the zone.
    addr = (request.remote_addr or UNKNOWN_IP).partition("%")[0]
    try:
        ip_address(addr)
    except ValueError:  # a proxy passed on a malformed X-Forwarded-For
        return UNKNOWN_IP
    return addr

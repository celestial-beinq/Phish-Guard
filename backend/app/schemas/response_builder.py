"""Consistent JSON error response builders for the Flask REST API."""

from flask import jsonify


def error_response(message: str, status_code: int, code: str = "BAD_REQUEST"):
    return jsonify({"error": message, "code": code}), status_code

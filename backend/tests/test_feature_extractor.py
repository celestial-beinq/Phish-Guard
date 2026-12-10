"""Unit tests for Algorithm 3.2 lexical URL feature extraction."""

import numpy as np
from app.services.feature_extractor import extract_features_vector


def test_section_3_6_3_illustration_url():
    # Illustration URL from page 28 of the specification. x1 is now the domain
    # length (35 for "secure-login.paypal.com.example.net"), not the full URL length (54).
    url = "http://secure-login.paypal.com.example.net/verify?id=1"
    vec = extract_features_vector(url)
    expected = np.array([35, 4, 1, 3, 0, 0, 3, 0, 2], dtype=np.float64)
    assert np.array_equal(vec, expected)


def test_ipv4_host_sets_ip_flag_and_zeroes_subdomains():
    url = "https://192.168.1.50/login?next=bank"
    vec = extract_features_vector(url)
    assert vec[3] == 0  # x4: subdomains = 0 for numeric IP host
    assert vec[4] == 1  # x5: has_ip_in_host = 1
    assert vec[5] == 1  # x6: uses_https = 1
    assert vec[6] == 2  # x7: login + bank
    assert vec[8] == 2  # x9: ? and =


def test_shortening_service_detection():
    url = "https://bit.ly/3xExample"
    vec = extract_features_vector(url)
    assert vec[5] == 1  # HTTPS
    assert vec[7] == 1  # Shortening host


def test_domain_length_ignores_path_and_query():
    short = extract_features_vector("https://en.wikipedia.org")
    long = extract_features_vector("https://en.wikipedia.org/wiki/Logistic_regression?x=1")
    assert short[0] == long[0] == len("en.wikipedia.org")

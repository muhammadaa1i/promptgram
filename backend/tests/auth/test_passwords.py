from app.services.passwords import hash_password, verify_dummy, verify_password


def test_hash_is_scrypt_and_salted() -> None:
    first, second = hash_password("secret-pw"), hash_password("secret-pw")
    assert first.startswith("scrypt:")
    assert first != second


def test_verify_accepts_only_the_right_password() -> None:
    hashed = hash_password("secret-pw")
    assert verify_password(hashed, "secret-pw")
    assert not verify_password(hashed, "secret-px")


def test_dummy_check_never_matches() -> None:
    assert verify_dummy("anything") is False

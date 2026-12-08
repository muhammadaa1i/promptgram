"""create register_attempts (register requests per IP, ADR 0043)

Revision ID: 0011
Revises: 0010
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0011"
down_revision = "0010"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "register_attempts",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=False)),
        sa.Column("ip", postgresql.INET(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_register_attempts_ip_time",
        "register_attempts",
        ["ip", "created_at"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_register_attempts_ip_time", table_name="register_attempts"
    )
    op.drop_table("register_attempts")

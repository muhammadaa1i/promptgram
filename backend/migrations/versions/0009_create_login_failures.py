"""create login_failures (failed logins per IP, ADR 0041)

Revision ID: 0009
Revises: 0008
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "login_failures",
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
        "ix_login_failures_ip_time", "login_failures", ["ip", "created_at"]
    )


def downgrade() -> None:
    op.drop_index("ix_login_failures_ip_time", table_name="login_failures")
    op.drop_table("login_failures")

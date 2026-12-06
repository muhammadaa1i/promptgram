"""drop ix_comments_author_time (comment limit counts write_events)

Revision ID: 0008
Revises: 0007
"""

from alembic import op

revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_index("ix_comments_author_time", table_name="comments")


def downgrade() -> None:
    op.create_index(
        "ix_comments_author_time", "comments", ["author_id", "created_at"]
    )

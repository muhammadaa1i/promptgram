"""create bookmarks (a member's saved posts, private)

Revision ID: 0014
Revises: 0013
"""

import sqlalchemy as sa
from alembic import op

revision = "0014"
# 0012 (F1) and 0013 (F3) merge first; this is rebased onto 0013 then.
down_revision = "0013"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "bookmarks",
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("post_id", sa.BigInteger(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["post_id"], ["posts.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_id", "post_id"),
    )
    op.create_index(
        "ix_bookmarks_user_saved",
        "bookmarks",
        ["user_id", "created_at", "post_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_bookmarks_user_saved", table_name="bookmarks")
    op.drop_table("bookmarks")

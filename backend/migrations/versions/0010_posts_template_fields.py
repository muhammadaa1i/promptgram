"""posts: notes -> description, model optional (template 04-api.md)

Revision ID: 0010
Revises: 0009
"""

import sqlalchemy as sa
from alembic import op

revision = "0010"
down_revision = "0009"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.alter_column("posts", "notes", new_column_name="description")
    op.alter_column(
        "posts", "model", existing_type=sa.String(length=60), nullable=True
    )


def downgrade() -> None:
    # NOT NULL comes back, so posts without a model get an empty one.
    op.execute("UPDATE posts SET model = '' WHERE model IS NULL")
    op.alter_column(
        "posts", "model", existing_type=sa.String(length=60), nullable=False
    )
    op.alter_column("posts", "description", new_column_name="notes")

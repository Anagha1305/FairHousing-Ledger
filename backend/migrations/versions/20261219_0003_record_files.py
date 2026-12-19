"""Store papers shared with an application or lease.

Revision ID: 20261219_0003
Revises: 20261212_0002
"""
from alembic import op
import sqlalchemy as sa

revision = "20261219_0003"
down_revision = "20261212_0002"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "record_files",
        sa.Column("file_id", sa.String(50), primary_key=True),
        sa.Column("record_type", sa.String(20), nullable=False),
        sa.Column("record_id", sa.String(50), nullable=False),
        sa.Column("filename", sa.String(255), nullable=False),
        sa.Column("content", sa.LargeBinary(), nullable=False),
        sa.Column("uploaded_by", sa.String(50), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_record_files_record", "record_files", ["record_type", "record_id"])


def downgrade():
    op.drop_index("ix_record_files_record", table_name="record_files")
    op.drop_table("record_files")

"""Track asynchronous agreement analysis jobs.

Revision ID: 20261212_0002
Revises: 20261212_0001
"""
from alembic import op
import sqlalchemy as sa

revision = "20261212_0002"
down_revision = "20261212_0001"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "compliance_jobs",
        sa.Column("job_id", sa.String(50), primary_key=True),
        sa.Column("created_by", sa.String(50), nullable=False),
        sa.Column("role", sa.String(20), nullable=False),
        sa.Column("filename", sa.String(255), nullable=False),
        sa.Column("file_type", sa.String(50), nullable=False),
        sa.Column("allow_external_llm", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("status", sa.String(20), nullable=False, server_default="queued"),
        sa.Column("report_id", sa.String(50), nullable=True),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("started_at", sa.DateTime(), nullable=True),
        sa.Column("finished_at", sa.DateTime(), nullable=True),
    )
    op.create_index("ix_compliance_jobs_created_by", "compliance_jobs", ["created_by"])
    op.create_index("ix_compliance_jobs_status", "compliance_jobs", ["status"])
    op.create_index("ix_compliance_jobs_report_id", "compliance_jobs", ["report_id"])


def downgrade():
    op.drop_index("ix_compliance_jobs_report_id", table_name="compliance_jobs")
    op.drop_index("ix_compliance_jobs_status", table_name="compliance_jobs")
    op.drop_index("ix_compliance_jobs_created_by", table_name="compliance_jobs")
    op.drop_table("compliance_jobs")

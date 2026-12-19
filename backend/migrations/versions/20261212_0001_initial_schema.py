"""Create the current schema and upgrade databases from the prototype schema.

Revision ID: 20261212_0001
Revises:
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect

from app.database import Base
import app.models  # noqa: F401 - register model metadata

revision = "20261212_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    # Create tables absent from older installations, then add columns that the
    # prototype previously patched during every application startup.
    # This baseline predates the job table; keep it for the follow-up revision
    # so fresh installs and upgrades from older databases follow one path.
    Base.metadata.create_all(bind=bind, tables=[table for table in Base.metadata.sorted_tables if table.name not in {"compliance_jobs", "record_files"}])
    additions = {
        "properties": {
            "broker_code": sa.String(50), "deal_value": sa.Float(),
            "deal_duration": sa.String(50),
            "listing_type": sa.Column("listing_type", sa.String(20), nullable=False, server_default="Rent"),
            "monthly_rent_price": sa.Float(), "sale_price": sa.Float(),
        },
        "leases": {"broker_code": sa.String(50), "deal_value": sa.Float(), "deal_duration": sa.String(50)},
        "documents": {"property_id": sa.String(50)},
        "rental_applications": {
            "request_type": sa.Column("request_type", sa.String(20), nullable=False, server_default="Rent"),
        },
        "compliance_reports": {"created_by": sa.String(50)},
        "brokers": {"landlord_id": sa.String(50)},
    }
    inspector = inspect(bind)
    for table_name, columns in additions.items():
        if not inspector.has_table(table_name):
            continue
        present = {column["name"] for column in inspector.get_columns(table_name)}
        for name, definition in columns.items():
            if name not in present:
                column = definition if isinstance(definition, sa.Column) else sa.Column(name, definition)
                op.add_column(table_name, column)
                present.add(name)


def downgrade():
    # This baseline revision can own data on existing databases; automatic
    # table drops would be destructive, so it intentionally has no downgrade.
    pass

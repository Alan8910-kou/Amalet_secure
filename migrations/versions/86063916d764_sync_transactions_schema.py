"""sync transactions schema

Revision ID: 86063916d764
Revises: 8ee56f9b728f
Create Date: 2026-03-05 17:48:48.277071

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '86063916d764'
down_revision: Union[str, Sequence[str], None] = '8ee56f9b728f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass

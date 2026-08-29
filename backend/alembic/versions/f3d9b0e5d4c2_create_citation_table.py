"""create citation table

Revision ID: f3d9b0e5d4c2
Revises: e2c8a9f4c3b1
Create Date: 2026-07-28 10:50:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'f3d9b0e5d4c2'
down_revision = '3d4e5f6a7b8c'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table('citations',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('message_id', sa.String(), nullable=False),
        sa.Column('document_id', sa.String(), nullable=False),
        sa.Column('page_number', sa.Integer(), nullable=False),
        sa.Column('chunk_id', sa.String(), nullable=False),
        sa.ForeignKeyConstraint(['chunk_id'], ['chunks.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['document_id'], ['documents.id'], ondelete='CASCADE'),
        # Note: messages table will be created in a subsequent migration, but we define the constraint here.
        sa.ForeignKeyConstraint(['message_id'], ['messages.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('citations')

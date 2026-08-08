"""create chunk and embedding tables

Revision ID: e2c8a9f4c3b1
Revises: 1e5765d70f80
Create Date: 2026-07-28 10:45:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'e2c8a9f4c3b1'
down_revision = '1e5765d70f80'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table('chunks',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('document_id', sa.String(), nullable=False),
        sa.Column('page_number', sa.Integer(), nullable=False),
        sa.Column('chunk_index', sa.Integer(), nullable=False),
        sa.Column('content', sa.String(), nullable=False),
        sa.ForeignKeyConstraint(['document_id'], ['documents.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    op.create_table('embeddings',
        sa.Column('id', sa.String(), nullable=False),
        sa.Column('chunk_id', sa.String(), nullable=False),
        sa.Column('vector_id', sa.String(), nullable=False),
        sa.Column('embedding_provider', sa.String(), nullable=False),
        sa.ForeignKeyConstraint(['chunk_id'], ['chunks.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('embeddings')
    op.drop_table('chunks')

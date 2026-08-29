"""add collection and tags to documents

Revision ID: b2c3d4e5f6a7
Revises: a1b2c3d4e5f6
Create Date: 2026-08-29 16:35:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b2c3d4e5f6a7'
down_revision = 'a1b2c3d4e5f6'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Use batch_alter_table for portability across database dialects
    with op.batch_alter_table('documents') as batch_op:
        batch_op.add_column(sa.Column('file_type', sa.String(), server_default='pdf', nullable=False))
        batch_op.add_column(sa.Column('collection_id', sa.String(), nullable=True))
        batch_op.add_column(sa.Column('tags', sa.JSON(), nullable=True))
        batch_op.add_column(sa.Column('error_message', sa.String(), nullable=True))
        batch_op.add_column(sa.Column('is_pinned', sa.Boolean(), server_default='false', nullable=False))
        batch_op.create_foreign_key(
            'fk_documents_collection_id_collections',
            'collections',
            ['collection_id'],
            ['id'],
            ondelete='SET NULL'
        )


def downgrade() -> None:
    with op.batch_alter_table('documents') as batch_op:
        batch_op.drop_constraint('fk_documents_collection_id_collections', type_='foreignkey')
        batch_op.drop_column('is_pinned')
        batch_op.drop_column('error_message')
        batch_op.drop_column('tags')
        batch_op.drop_column('collection_id')
        batch_op.drop_column('file_type')

from sqlalchemy.orm import Session
from app.services.ai_engine.execution.exceptions import TransactionError

class TransactionManager:
    """
    Coordinates database transactions, nested savepoint locks, and commits.
    Enforces ACID operations for the AI Execution Engine.
    """
    def __init__(self, db: Session):
        self.db = db
        self._transaction = None

    def begin(self):
        """
        Acquires a transaction handle or nested savepoint.
        """
        try:
            if self.db.in_transaction():
                self._transaction = self.db.begin_nested()
            else:
                # If transaction is not started, let SQLAlchemy coordinate
                self._transaction = self.db
        except Exception as e:
            raise TransactionError(f"Failed to initialize transaction: {str(e)}") from e

    def commit(self):
        """
        Commits all executed modifications.
        """
        try:
            # Flush changes to DB
            self.db.flush()
            if self._transaction and self._transaction is not self.db:
                self._transaction.commit()
            else:
                self.db.commit()
        except Exception as e:
            self.rollback()
            raise TransactionError(f"Transaction commit failed; executed rollback: {str(e)}") from e

    def rollback(self):
        """
        Rolls back the entire transaction.
        """
        try:
            if self._transaction and self._transaction is not self.db:
                self._transaction.rollback()
            else:
                self.db.rollback()
        except Exception as e:
            import logging
            logging.getLogger("AI_ENGINE").error(f"Database rollback execution crashed: {str(e)}")

    def acquire_lock(self, model, row_id: int):
        """
        Acquires a row-level write lock (SELECT FOR UPDATE) on the target database entity.
        """
        try:
            self.db.query(model).filter(model.id == row_id).with_for_update().first()
        except Exception as e:
            raise TransactionError(f"Failed to acquire row lock on {model.__name__} (id={row_id}): {str(e)}") from e

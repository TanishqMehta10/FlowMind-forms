import logging
from sqlalchemy.orm import Session
from app.services.ai_engine.execution.transaction_manager import TransactionManager

class RollbackManager:
    """
    Coordinates state revert operations in the database.
    Leverages transaction coordinator rollbacks to guarantee complete ACID consistency.
    """
    def __init__(self, tx_manager: TransactionManager):
        self.tx_manager = tx_manager

    def rollback_execution(self, context) -> str:
        """
        Triggers a rollback of the transaction, logging errors and updating context flags.
        """
        logger = logging.getLogger("AI_ENGINE")
        logger.warning(f"Patch execution failed on plan {context.plan_id}. Triggering rollback...")
        
        try:
            self.tx_manager.rollback()
            context.rollback_status = "SUCCESS"
        except Exception as e:
            logger.error(f"Rollback failed: {e}")
            context.rollback_status = "FAILED"
            
        return context.rollback_status

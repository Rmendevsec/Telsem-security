import asyncio
import time
from tasks.scanner_tasks import ScannerTasks

class BackgroundTaskManager:
    """Manage background tasks and scheduling"""
    
    def __init__(self):
        self.scanner_tasks = ScannerTasks()
        self.running = False
    
    async def start(self):
        """Start background task manager"""
        self.running = True
        print("Background task manager started")
        
        while self.running:
            try:
                # Check for scheduled scans every minute
                await self.scanner_tasks.schedule_recurring_scans()
                
                # Wait for next iteration
                await asyncio.sleep(60)
                
            except Exception as e:
                print(f"Error in background task manager: {str(e)}")
                await asyncio.sleep(60)  # Continue even if there's an error
    
    async def stop(self):
        """Stop background task manager"""
        self.running = False
        print("Background task manager stopped")

# For running as a separate process
async def main():
    task_manager = BackgroundTaskManager()
    try:
        await task_manager.start()
    except KeyboardInterrupt:
        await task_manager.stop()

if __name__ == "__main__":
    asyncio.run(main())
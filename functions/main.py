import os
import sys

# Ensure workspace root is in sys.path so backend.main can be imported
functions_dir = os.path.dirname(os.path.abspath(__file__))
root_dir = os.path.dirname(functions_dir)
if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

from firebase_functions import https_fn
from backend.main import app

# Expose the FastAPI application through Firebase 2nd Gen HTTPS Function 'api' in asia-south1
@https_fn.on_request(region="asia-south1", memory=512)
def api(req: https_fn.Request) -> https_fn.Response:
    return https_fn.Response.from_app(app, req)

from flask import Blueprint, jsonify, request
from services.train_service import train_model
from role_routes import auth_required

train_bp = Blueprint("train", __name__)

@train_bp.route("/train", methods=["POST"])
@auth_required("admin")
def train():
    result = train_model()
    return jsonify(result)
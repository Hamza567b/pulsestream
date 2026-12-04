from flask import Flask
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


def create_app(config=None):
    app = Flask(__name__)
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///pulsestream.db"
    app.config["MSG_RATE_LIMIT"] = 5      # messages per window
    app.config["MSG_RATE_WINDOW"] = 10    # seconds
    app.config.update(config or {})
    db.init_app(app)
    from .routes import api
    app.register_blueprint(api)
    with app.app_context():
        db.create_all()
        from .seed import seed
        seed()
    return app

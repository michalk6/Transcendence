import json

from channels.generic.websocket import AsyncJsonWebsocketConsumer


class SafeJsonWebsocketConsumer(AsyncJsonWebsocketConsumer):
    async def decode_json(self, text_data):
        try:
            return json.loads(text_data)
        except ValueError:
            return None

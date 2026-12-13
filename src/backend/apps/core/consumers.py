import json

from channels.generic.websocket import AsyncJsonWebsocketConsumer


class SafeJsonWebsocketConsumer(AsyncJsonWebsocketConsumer):
    async def receive(self, text_data=None, bytes_data=None, **kwargs):
        try:
            content = json.loads(text_data)
        except (TypeError, ValueError):
            content = None
        await self.receive_json(content)

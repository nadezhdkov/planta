import json


def handler(event, context):
    """Recebe um evento e devolve uma saudação. É isso que roda quando a função é chamada."""
    nome = event.get("nome", "mundo")
    return {"statusCode": 200, "body": json.dumps({"mensagem": f"Olá, {nome}!"})}

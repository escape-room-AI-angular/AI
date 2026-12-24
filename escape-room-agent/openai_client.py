import os
from dotenv import load_dotenv
from openai import OpenAI
import truststore
truststore.inject_into_ssl()
load_dotenv()
client = OpenAI(
    api_key=os.getenv("API_KEY"),
    base_url=os.getenv("BASE_URL") 
    )

user = input()
response = client.responses.create(
    model=os.getenv("MODEL"),
    input=user,
)
print(response.output_text)
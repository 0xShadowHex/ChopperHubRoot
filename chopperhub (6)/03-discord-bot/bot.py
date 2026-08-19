import asyncio
import os
from datetime import datetime, timezone

import aiohttp
import discord
from discord.ext import commands, tasks

DISCORD_TOKEN = os.environ["DISCORD_BOT_TOKEN"]
GUILD_ID = int(os.environ["DISCORD_GUILD_ID"])
SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_SERVICE_ROLE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
POLL_SECONDS = int(os.getenv("POLL_SECONDS", "15"))
CATEGORY_ID = int(os.environ["DISCORD_CHANNEL_CATEGORY_ID"]) if os.getenv("DISCORD_CHANNEL_CATEGORY_ID") else None

intents = discord.Intents.default()
intents.guilds = True
intents.members = True
bot = commands.Bot(command_prefix="!", intents=intents)


def headers():
    return {
        "apikey": SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=representation",
    }


async def supabase_get(path):
    async with aiohttp.ClientSession(headers=headers()) as session:
        async with session.get(f"{SUPABASE_URL}/rest/v1/{path}") as response:
            response.raise_for_status()
            return await response.json()


async def supabase_patch(user_id, payload):
    async with aiohttp.ClientSession(headers=headers()) as session:
        async with session.patch(f"{SUPABASE_URL}/rest/v1/users?id=eq.{user_id}", json=payload) as response:
            response.raise_for_status()
            return await response.json()


async def provision_user(record, guild):
    discord_id = int(record["discord_id"])
    member = guild.get_member(discord_id)
    if member is None:
        try:
            member = await guild.fetch_member(discord_id)
        except discord.NotFound:
            return

    channel_name = f"{member.display_name.lower().replace(' ', '-')[:70]}-private"
    overwrites = {
        guild.default_role: discord.PermissionOverwrite(view_channel=False),
        member: discord.PermissionOverwrite(view_channel=True, send_messages=True, read_message_history=True),
        guild.me: discord.PermissionOverwrite(view_channel=True, send_messages=True, manage_channels=True, manage_webhooks=True),
    }
    category = guild.get_channel(CATEGORY_ID) if CATEGORY_ID else None
    channel = await guild.create_text_channel(channel_name, category=category, overwrites=overwrites, reason="ChopperHub private channel")
    discord_webhook = await channel.create_webhook(name=f"{member.display_name}'s Servant", reason="ChopperHub user webhook")
    await channel.send("Hello World, webhook url")
    await supabase_patch(record["id"], {
        "discord_channel_id": str(channel.id),
        "discord_webhook_id": str(discord_webhook.id),
        "provisioned_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    })


@tasks.loop(seconds=POLL_SECONDS)
async def provision_loop():
    guild = bot.get_guild(GUILD_ID)
    if guild is None:
        return
    try:
        pending = await supabase_get("users?select=id,discord_id,username&discord_channel_id=is.null&order=created_at.asc&limit=25")
        for record in pending:
            try:
                await provision_user(record, guild)
            except Exception as error:
                print(f"Provisioning failed for {record.get('discord_id')}: {error}")
    except Exception as error:
        print(f"Provisioning poll failed: {error}")


@bot.event
async def on_ready():
    print(f"ChopperHub bot online as {bot.user} in {len(bot.guilds)} guild(s)")
    if not provision_loop.is_running():
        provision_loop.start()


bot.run(DISCORD_TOKEN)

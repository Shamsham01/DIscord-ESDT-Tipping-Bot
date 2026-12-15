const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionsBitField,
  StringSelectMenuBuilder
} = require('discord.js');

const PREFIX = 'football-fixture-picker:';
const PAGE_SIZE = 25;
const TIMEOUT_MS = 5 * 60 * 1000;
const kickoffLabel = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC'
});

function isFixturePickerComponent(customId) {
  return customId.startsWith(PREFIX);
}

async function pickFootballFixtures(interaction, matches, { competition, channel, amount, tokenTicker }) {
  const eligible = new Map();
  for (const match of matches) {
    if (match?.id == null || !match.homeTeam?.name || !match.awayTeam?.name ||
        !['TIMED', 'SCHEDULED'].includes(match.status) || !(Date.parse(match.utcDate) > Date.now())) continue;
    eligible.set(String(match.id), match);
  }
  const fixtures = [...eligible.values()].sort((a, b) => Date.parse(a.utcDate) - Date.parse(b.utcDate));
  const finish = (content) => ({ content, components: [], allowedMentions: { parse: [] } });
  if (!fixtures.length) {
    await interaction.editReply(finish('No upcoming games with a kickoff time are available to post.'));
    return [];
  }

  const id = (action) => `${PREFIX}${interaction.id}:${action}`;
  const selected = new Set();
  const pages = Math.ceil(fixtures.length / PAGE_SIZE);
  let page = 0;
  const pageMatches = () => fixtures.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const selectId = () => id(`select:${page}`);
  const controls = ['previous', 'next', 'cancel', 'post'];
  const button = (action, label, style, disabled = false) => new ButtonBuilder()
    .setCustomId(id(action)).setLabel(label).setStyle(style).setDisabled(disabled);
  function render() {
    const visible = pageMatches();
    const select = new StringSelectMenuBuilder()
      .setCustomId(selectId())
      .setPlaceholder('Choose games to post')
      .setMinValues(0)
      .setMaxValues(visible.length)
      .addOptions(visible.map((match) => ({
        label: `${match.homeTeam.name} vs ${match.awayTeam.name}`.slice(0, 100),
        description: `${kickoffLabel.format(new Date(match.utcDate))} UTC`,
        value: String(match.id),
        default: selected.has(String(match.id))
      })));
    const buttons = [];
    if (pages > 1) {
      buttons.push(button('previous', 'Previous', ButtonStyle.Secondary, page === 0));
      buttons.push(button('next', 'Next', ButtonStyle.Secondary, page === pages - 1));
    }
    buttons.push(button('cancel', 'Cancel', ButtonStyle.Secondary));
    buttons.push(button('post', `Post selected (${selected.size})`, ButtonStyle.Primary, !selected.size));
    return {
      ...finish(`**${competition} · Choose fixtures**\n${fixtures.length} upcoming games · Page ${page + 1}/${pages}\n` +
        `Destination: <#${channel.id}> · Stake: ${amount} ${tokenTicker}\nOnly selected games will be posted.`),
      components: [
        new ActionRowBuilder().addComponents(select),
        new ActionRowBuilder().addComponents(...buttons)
      ]
    };
  }

  const message = await interaction.editReply(render());
  const deadline = Date.now() + TIMEOUT_MS;
  while (Date.now() < deadline) {
    let component;
    try {
      component = await message.awaitMessageComponent({
        time: Math.max(1, deadline - Date.now()),
        filter: (candidate) => candidate.user.id === interaction.user.id &&
          candidate.guildId === interaction.guildId &&
          (candidate.isStringSelectMenu()
            ? candidate.customId === selectId()
            : candidate.isButton() && controls.some((action) => candidate.customId === id(action)))
      });
    } catch (error) {
      if (error.code !== 'InteractionCollectorError') throw error;
      break;
    }

    if (!component.memberPermissions?.has(PermissionsBitField.Flags.Administrator)) {
      await component.update(finish('Only administrators can post football fixtures. Nothing was posted.'));
      return [];
    }
    if (component.isStringSelectMenu()) {
      const values = new Set(component.values);
      for (const match of pageMatches()) {
        const matchId = String(match.id);
        if (values.has(matchId)) selected.add(matchId);
        else selected.delete(matchId);
      }
    } else if (component.customId === id('cancel')) {
      await component.update(finish('Fixture selection cancelled. Nothing was posted.'));
      return [];
    } else if (component.customId === id('post') && selected.size) {
      const chosen = fixtures.filter((match) => selected.has(String(match.id)) && Date.parse(match.utcDate) > Date.now());
      const started = selected.size - chosen.length;
      await component.update(finish(chosen.length
        ? `Posting ${chosen.length} selected fixture(s)…${started ? ` Skipped ${started} that reached kickoff.` : ''}`
        : 'The selected games have reached kickoff. Nothing was posted.'));
      return chosen;
    } else if (component.customId === id('previous')) {
      page = Math.max(0, page - 1);
    } else if (component.customId === id('next')) {
      page = Math.min(pages - 1, page + 1);
    }
    await component.update(render());
  }

  await interaction.editReply(finish('Fixture selection expired. Run /create-fixtures again to refresh the list.'));
  return [];
}

module.exports = { isFixturePickerComponent, pickFootballFixtures };

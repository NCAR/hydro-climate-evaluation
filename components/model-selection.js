// Historical CMIP6 members can differ from the future SSP3-7.0 members.
export const getEnsembleOptions = (settings, method, model, period) => {
  const availability = settings.ensemble_by_scenario?.[method]?.[model];
  if (availability) {
    const key = period.endsWith('.1981_2014')
      ? period
      : period.split('.')[0];
    return availability[key] ?? [];
  }
  // An empty member represents existing stores without a member directory.
  return settings.ensemble?.[method]?.[model] ?? [''];
};

export const getModelOptions = (settings, method, period) =>
  Object.fromEntries(
    Object.entries(settings.model[method] ?? {}).filter(([model]) =>
      getEnsembleOptions(settings, method, model, period).length > 0
    )
  );

export const resolveModelSelection = (settings, method, model, period, member) => {
  const models = getModelOptions(settings, method, period);
  const selectedModel = Object.prototype.hasOwnProperty.call(models, model)
    ? model
    : Object.keys(models)[0];
  if (!selectedModel) {
    throw new Error(`No model data is configured for ${method}/${period}`);
  }
  const members = getEnsembleOptions(settings, method, selectedModel, period);
  return {
    model: selectedModel,
    ensemble: members.includes(member) ? member : members[0],
  };
};

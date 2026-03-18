function validateAndExtract(filename) {
  const regex = /^(dd|ue|adwt)_(disp|resp)_\d{2}-\d{2}-\d{4}$/;

  if (!regex.test(filename)) {
    return null;
  }

  const parts = filename.split("_");

  return {
    type: parts[0] + "_" + parts[1],
    date: parts.slice(2).join("_"),
  };
}

export { validateAndExtract };

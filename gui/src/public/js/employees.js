$(function () {
  const port = Number(document.body.dataset.apiPort) || 3000;
  const url = `${location.protocol}//${location.hostname}:${port}/v1/employees`;
  const template = document.querySelector('#employee-row');

  function parseDate(value) {
    return moment.utc(value, 'YYYY-MM-DD', true);
  }

  function parseTime(value) {
    return moment.utc(value, 'HH:mm', true);
  }

  function formatDate(date) {
    return date ? parseDate(date).format('DD/MM/YYYY') : '—';
  }

  function formatWorkedDays(admissionDate, dismissalDate) {
    if (!admissionDate || !dismissalDate) return null;

    const admission = parseDate(admissionDate);
    const dismissal = parseDate(dismissalDate);
    if (!dismissal.isSameOrAfter(admission)) return null;

    const days = dismissal.diff(admission, 'days') + 1;
    return days === 1 ? '1 dia trabalhado' : `${days.toLocaleString('pt-BR')} dias trabalhados`;
  }

  function formatWorkedHours(startTime, endTime) {
    const start = parseTime(startTime);
    const end = parseTime(endTime);
    if (!end.isSameOrAfter(start)) return null;

    const duration = moment.duration(end.diff(start));
    const hours = String(duration.hours()).padStart(2, '0');
    const minutes = String(duration.minutes()).padStart(2, '0');
    return `${hours}h ${minutes}min`;
  }

  function employeeRow(employee, index) {
    const row = $(template.content.firstElementChild.cloneNode(true));
    const names = employee.name.split(/\s+/);
    const initials = names[0][0] + (names.length > 1 ? names.at(-1)[0] : '');

    row.attr('data-id', employee.id);
    row.find('.initials').text(initials.toUpperCase());
    row.find('.name').text(employee.name);
    row.find('.admission').text(formatDate(employee.admissionDate));
    row.find('.dismissal').text(formatDate(employee.dismissalDate));
    const days = formatWorkedDays(employee.admissionDate, employee.dismissalDate);
    if (days) {
      $('<small class="d-block text-body-secondary">').text(days).appendTo(row.find('.dismissal'));
    }
    row.find('.daily-hours').text(formatWorkedHours(employee.startTime, employee.endTime) ?? '—');
    row.find('.period').text(employee.closingPeriod);
    row.find('.edit').attr('aria-label', `Editar ${employee.name}, linha ${index + 1}`);
    row.find('.delete').attr('aria-label', `Excluir ${employee.name}, linha ${index + 1}`);
    return row[0];
  }

  const filters = document.getElementById('employee-filters');
  const sorting = $('#sort-employees');
  $('#closingPeriod option').slice(1).clone().appendTo('#filter-period');
  let criteria = { sort: 'admissionDate', order: 'asc' };
  let listRequest;
  let page = 1;

  function loadEmployees(target = 1) {
    listRequest?.abort();
    $('#refresh').prop('disabled', true);
    $('#employee-count, table, #pagination, #empty, #error').prop('hidden', true);
    $('#loading').prop('hidden', false);

    const data = { page: target, ...criteria };
    listRequest = $.ajax({ url, data, dataType: 'json', timeout: 10000 })
      .always(function () {
        $('#loading').prop('hidden', true);
        $('#refresh').prop('disabled', false);
      })
      .done(function (employees, status, xhr) {
        const total = Number(xhr.getResponseHeader('X-Total-Count'));
        const pages = Math.max(1, Number(xhr.getResponseHeader('X-Total-Pages')));
        if (target > pages) {
          loadEmployees(pages);
          return;
        }
        const changedPage = page !== target;
        page = target;

        $('tbody').empty().append(employees.map(employeeRow));
        const filtered = Object.keys(criteria).some((key) => key !== 'sort' && key !== 'order');
        $('#empty h2').text(filtered ? 'Nenhum funcionário encontrado com esses filtros' : 'Nenhum funcionário cadastrado');
        $('#employee-count').text(total).prop('hidden', false);
        $(employees.length ? 'table' : '#empty').prop('hidden', false);
        $('#pagination').prop('hidden', !employees.length);
        $('#previous-page').prop('disabled', page === 1);
        $('#next-page').prop('disabled', page >= pages);
        $('#page-number').text(`Página ${page} de ${pages}`);
        if (changedPage) {
          document.getElementById('title').focus();
        }
      })
      .fail(function (xhr, status) {
        if (status === 'abort') return;
        $('#error').prop('hidden', false);
        $('#retry').off('click').on('click', () => navigate(target));
      });
  }

  const editor = $('#employee-editor');
  const form = document.querySelector('#employee-form');
  const fields = $('#employee-fields');
  const save = $('#save-employee');
  const confirmSave = $('#confirm-save');
  const back = $('#back-to-form');
  const controls = editor.find('button');
  let employeeId;
  let detailRequest;
  let pendingSave;
  let saving = false;

  function updateWorkedDays() {
    const days = formatWorkedDays(form.elements.admissionDate.value, form.elements.dismissalDate.value);
    $('#worked-days').text(days ?? '').prop('hidden', !days);
  }

  function updateWorkedHours() {
    const hours = formatWorkedHours(form.elements.startTime.value, form.elements.endTime.value);
    $('#worked-hours').text(hours ? `Horas por dia: ${hours}` : '').prop('hidden', !hours);
  }

  $('#admissionDate, #dismissalDate').on('input change', updateWorkedDays);
  $('#startTime, #endTime').on('input change', updateWorkedHours);

  function showError(message) {
    $('#form-error').text(message).prop('hidden', false);
  }

  function clearErrors() {
    $('#form-error').prop('hidden', true);
    fields.find('.invalid-feedback').empty();
    fields.find('.is-invalid').removeClass('is-invalid').removeAttr('aria-invalid');
  }

  function showFieldErrors(errors) {
    fields.find('input, select').each(function () {
      const messages = errors[this.name];
      if (!messages) return;
      $(this).addClass('is-invalid').attr('aria-invalid', 'true');
      $(`#${this.name}-error`).text(messages[0]);
    });
    fields.find('.is-invalid').first().trigger('focus');
  }

  function validate(data) {
    const errors = {};
    if (!data.name) errors.name = ['Informe o nome do funcionário.'];
    else if (/\p{N}/u.test(data.name)) errors.name = ['O nome não pode conter números.'];

    const admission = parseDate(data.admissionDate);
    const dismissal = data.dismissalDate ? parseDate(data.dismissalDate) : null;
    if (!admission.isValid()) {
      errors.admissionDate = ['Informe uma data de admissão válida.'];
    }
    if (form.elements.dismissalDate.validity.badInput || (dismissal && !dismissal.isValid())) {
      errors.dismissalDate = ['Informe uma data de demissão válida.'];
    } else if (dismissal?.isBefore(admission, 'day')) {
      errors.dismissalDate = ['A demissão não pode ser anterior à admissão.'];
    }

    const start = parseTime(data.startTime);
    const end = parseTime(data.endTime);
    if (!start.isValid()) {
      errors.startTime = ['Informe um horário de início válido.'];
    }
    if (!end.isValid()) {
      errors.endTime = ['Informe um horário de término válido.'];
    } else if (end.isBefore(start, 'minute')) {
      errors.endTime = ['O término não pode ser anterior ao início do expediente.'];
    }
    if (!data.closingPeriod) errors.closingPeriod = ['Selecione a periodicidade de fechamento.'];
    showFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function showForm() {
    pendingSave = null;
    $('#editor-title').text(employeeId ? 'Editar funcionário' : 'Novo funcionário');
    $('#save-summary, #confirmation-actions').prop('hidden', true);
    $('#editor-actions').prop('hidden', false);
    fields.prop({ hidden: false, disabled: false });
  }

  function showConfirmation(data) {
    pendingSave = { id: employeeId, data };
    const days = formatWorkedDays(data.admissionDate, data.dismissalDate);
    $('#summary-name').text(data.name);
    $('#summary-admission').text(formatDate(data.admissionDate));
    $('#summary-dismissal').text(data.dismissalDate ? formatDate(data.dismissalDate) : 'Sem demissão');
    $('#summary-days').text(days ?? '').prop('hidden', !days);
    $('#summary-start').text(data.startTime);
    $('#summary-end').text(data.endTime);
    $('#summary-hours').text(formatWorkedHours(data.startTime, data.endTime));
    $('#summary-period').text(data.closingPeriod);

    $('#editor-title').text(employeeId ? 'Confirmar alterações' : 'Confirmar cadastro');
    fields.prop({ hidden: true, disabled: true });
    $('#editor-actions').prop('hidden', true);
    $('#save-summary, #confirmation-actions').prop('hidden', false);
    editor.scrollTop(0);
    $('#editor-title').trigger('focus');
  }

  back.on('click', function () {
    if (saving || !pendingSave) return;
    showForm();
    form.elements.name.focus();
  });

  editor.on('show.bs.modal', function (event) {
    employeeId = $(event.relatedTarget).closest('tr').attr('data-id');
    form.reset();
    updateWorkedDays();
    updateWorkedHours();
    clearErrors();
    $('#save-success, #delete-not-found').prop('hidden', true);
    showForm();
    $('#form-loading').prop('hidden', !employeeId);
    fields.add(save).prop('disabled', Boolean(employeeId));
    if (!employeeId) return;

    detailRequest = $.ajax({ url: `${url}/${employeeId}`, dataType: 'json', timeout: 10000 })
      .done(function (employee) {
        fields.find('input, select').each(function () {
          this.value = employee[this.name] ?? '';
        });
        updateWorkedDays();
        updateWorkedHours();
        fields.add(save).prop('disabled', false);
        form.elements.name.focus();
      })
      .fail(function (xhr, status) {
        if (status !== 'abort') {
          showError(xhr.responseJSON?.error?.message || 'Não foi possível carregar o funcionário.');
        }
      })
      .always(function () {
        $('#form-loading').prop('hidden', true);
      });
  });

  editor.on('shown.bs.modal', function () {
    if (!employeeId) form.elements.name.focus();
  });

  editor.on('hide.bs.modal', function (event) {
    if (saving) {
      event.preventDefault();
      return;
    }
    pendingSave = null;
    detailRequest?.abort();
  });

  $(form).on('submit', function (event) {
    event.preventDefault();
    if (saving || pendingSave || fields.prop('disabled')) return;
    clearErrors();
    const data = Object.fromEntries(new FormData(form));
    data.name = data.name.trim();
    data.dismissalDate ||= null;
    if (validate(data)) showConfirmation(data);
  });

  confirmSave.on('click', function () {
    if (saving || !pendingSave) return;
    const { id, data } = pendingSave;
    saving = true;
    controls.prop('disabled', true);
    confirmSave.text('Salvando…');
    $.ajax({
      url: id ? `${url}/${id}` : url,
      method: id ? 'PUT' : 'POST',
      contentType: 'application/json',
      data: JSON.stringify(data),
      timeout: 10000,
    })
      .always(function () {
        saving = false;
        controls.prop('disabled', false);
        confirmSave.text('Confirmar');
      })
      .done(function () {
        bootstrap.Modal.getInstance(editor[0]).hide();
        $('#save-success').text(id ? 'Funcionário atualizado.' : 'Funcionário cadastrado.')
          .prop('hidden', false);
        loadEmployees();
      })
      .fail(function (xhr) {
        showForm();
        form.elements.name.focus();
        const response = xhr.responseJSON;
        if (response?.errors) showFieldErrors(response.errors);
        showError(response?.error?.message || response?.message || 'Não foi possível confirmar o salvamento. Confira a lista antes de tentar novamente.');
      });
  });

  const deleteModal = $('#employee-action');
  const confirmDelete = $('#confirm-delete');
  let deleteId;
  let deleting = false;

  deleteModal.on('show.bs.modal', function (event) {
    const row = $(event.relatedTarget).closest('tr');
    deleteId = row.attr('data-id');
    $('#save-success, #delete-not-found, #delete-error').prop('hidden', true);
    $('#action-name').text(row.find('.name').text());
    $('#action-admission').text(row.find('.admission').text());
    $('#action-id').text(`ID: ${deleteId}`);
  });

  deleteModal.on('shown.bs.modal', function () {
    $('#cancel-delete').trigger('focus');
  });

  deleteModal.on('hide.bs.modal', function (event) {
    if (deleting) event.preventDefault();
    else deleteId = null;
  });

  function closeAndRefresh() {
    bootstrap.Modal.getInstance(deleteModal[0]).hide();
    loadEmployees(page);
    $('#new-employee').trigger('focus');
  }

  confirmDelete.on('click', function () {
    if (!deleteId || deleting) return;
    deleting = true;
    $('#delete-error').prop('hidden', true);
    deleteModal.find('button').prop('disabled', true);
    confirmDelete.text('Excluindo…');

    $.ajax({ url: `${url}/${deleteId}`, method: 'DELETE', timeout: 10000 })
      .always(function () {
        deleting = false;
        deleteModal.find('button').prop('disabled', false);
        confirmDelete.text('Excluir');
      })
      .done(function () {
        closeAndRefresh();
        $('#save-success').text('Funcionário excluído.').prop('hidden', false);
      })
      .fail(function (xhr) {
        if (xhr.status === 404) {
          closeAndRefresh();
          $('#delete-not-found').prop('hidden', false);
          return;
        }
        const message = xhr.responseJSON?.error?.message ||
          'Não foi possível confirmar a exclusão. Confira a lista antes de tentar novamente.';
        $('#delete-error').text(message).prop('hidden', false);
        $('#cancel-delete').trigger('focus');
      });
  });

  $('#admission-from, #admission-to').on('input change', function () {
    const from = parseDate(filters.elements.admissionFrom.value);
    const to = parseDate(filters.elements.admissionTo.value);
    filters.elements.admissionTo.setCustomValidity(
      to.isBefore(from) ? 'A data final não pode ser anterior à inicial.' : '',
    );
  });

  $(filters).on('submit', function (event) {
    event.preventDefault();
    const [sort, order] = sorting.val().split(':');
    criteria = { sort, order };
    for (const [key, value] of new FormData(filters)) {
      if (value.trim()) criteria[key] = value.trim();
    }
    $('[data-sort]').each(function () {
      const active = this.dataset.sort === sort;
      const direction = order === 'asc' ? 'ascending' : 'descending';
      $(this).closest('th').attr('aria-sort', active ? direction : null);
      $(this).find('span').text(active ? (order === 'asc' ? '↑' : '↓') : '↕');
    });
    $('#save-success, #delete-not-found').prop('hidden', true);
    loadEmployees();
  });

  function navigate(target) {
    if (!filters.reportValidity()) return;
    for (const [key, value] of new FormData(filters)) {
      if (value.trim() !== (criteria[key] ?? '')) {
        filters.requestSubmit();
        return;
      }
    }
    loadEmployees(target);
  }

  sorting.on('change', function () {
    if (!filters.reportValidity()) {
      sorting.val(`${criteria.sort}:${criteria.order}`);
      return;
    }
    filters.requestSubmit();
  });
  $('[data-sort]').on('click', function () {
    const sort = this.dataset.sort;
    const order = sorting.val() === `${sort}:asc` ? 'desc' : 'asc';
    sorting.val(`${sort}:${order}`).trigger('change');
  });
  $('#clear-filters').on('click', function () {
    filters.reset();
    filters.elements.admissionTo.setCustomValidity('');
    filters.requestSubmit();
  });
  $('#refresh').on('click', () => filters.requestSubmit());
  $('#previous-page').on('click', () => navigate(page - 1));
  $('#next-page').on('click', () => navigate(page + 1));
  loadEmployees();
});

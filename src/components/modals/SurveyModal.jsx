import Modal from "../ui/Modal";
import SurveyFormPanel from "../panels/SurveyFormPanel";

export default function SurveyModal({ me, email, onSubmit, onSavePersonalDetails, onClose }) {
  return (
    <Modal title="Complete Your Alumni Info" onClose={onClose}>
      <p className="modal-sub">A few quick details to keep your alumni tracer record current. You can update these later from "Complete the Alumni Survey" in the sidebar.</p>
      <SurveyFormPanel
        me={me}
        email={email}
        onSubmit={onSubmit}
        onSavePersonalDetails={onSavePersonalDetails}
        showPersonalDetails
        submitLabel="Save & continue"
      />
    </Modal>
  );
}